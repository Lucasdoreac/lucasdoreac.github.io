"""Guard repository imports against packages missing from the committed manifest."""

import json
import re
import subprocess
from functools import lru_cache
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).parents[1]
IMPORT = re.compile(
    r"\bfrom\s+['\"]([^'\"]+)['\"]"
    r"|\bimport\s*(?:\(\s*)?['\"]([^'\"]+)['\"]"
    r"|\brequire\s*\(\s*['\"]([^'\"]+)['\"]"
)


@lru_cache(maxsize=1)
def node_builtin_modules():
    output = subprocess.check_output(
        ["node", "-p", "JSON.stringify(require('module').builtinModules)"],
        text=True,
        timeout=10,
    )
    return set(json.loads(output))


def package_name(specifier):
    if specifier.startswith(("node:", "#", ".", "/", "@/")):
        return None
    if specifier in node_builtin_modules():
        return None
    parts = specifier.split("/")
    return "/".join(parts[:2]) if parts[0].startswith("@") else parts[0]


SOURCE_SUFFIXES = {".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs"}
IGNORED_DIRS = {".git", "node_modules", ".next", "out", "build", "dist"}


def javascript_sources(root):
    import os

    for directory, subdirs, filenames in os.walk(root):
        subdirs[:] = [name for name in subdirs if name not in IGNORED_DIRS]
        for filename in filenames:
            source = Path(directory) / filename
            if source.suffix in SOURCE_SUFFIXES:
                yield source


def imported_packages(source):
    return {
        package
        for match in IMPORT.finditer(source)
        if (package := package_name(next(spec for spec in match.groups() if spec)))
    }


class DependencyManifestTests(unittest.TestCase):
    def test_repository_imports_are_declared_dependencies(self):
        manifest = json.loads((ROOT / "package.json").read_text())
        declared = set(manifest.get("dependencies", {})) | set(manifest.get("devDependencies", {}))
        imported = set()
        for source in javascript_sources(ROOT):
            imported.update(imported_packages(source.read_text()))
        self.assertFalse(imported - declared, f"undeclared repository imports: {sorted(imported - declared)}")

    def test_source_discovery_includes_root_and_scripts_and_prunes_generated_dirs(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "next.config.mjs").write_text("import x from 'config-only-package';")
            (root / "scripts").mkdir()
            (root / "scripts" / "check.ts").write_text("import x from 'script-only-package';")
            (root / "node_modules" / "fake").mkdir(parents=True)
            (root / "node_modules" / "fake" / "index.js").write_text("import x from 'ignored-package';")
            found = {source.relative_to(root).as_posix() for source in javascript_sources(root)}
            self.assertEqual(found, {"next.config.mjs", "scripts/check.ts"})

    def test_internal_aliases_and_node_builtins_are_not_npm_dependencies(self):
        self.assertIsNone(package_name("@/components/Button"))
        self.assertIsNone(package_name("#internal/entry"))
        self.assertIsNone(package_name("child_process"))
        self.assertIsNone(package_name("node:fs"))

    def test_collects_static_dynamic_side_effect_and_commonjs_imports(self):
        source = """
        import { Icon } from '@scope/ui/icons';
        import 'theme/reset.css';
        const legacy = require('legacy-pkg');
        const lazy = import('lazy-pkg/feature');
        """
        self.assertEqual(
            imported_packages(source),
            {"@scope/ui", "theme", "legacy-pkg", "lazy-pkg"},
        )


if __name__ == "__main__":
    unittest.main()
