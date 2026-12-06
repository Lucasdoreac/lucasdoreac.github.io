"""Guard direct app imports against packages missing from the committed manifest."""

import json
import re
import unittest
from pathlib import Path


ROOT = Path(__file__).parents[1]
IMPORT = re.compile(
    r"\bfrom\s+['\"]([^'\"]+)['\"]"
    r"|\bimport\s*(?:\(\s*)?['\"]([^'\"]+)['\"]"
    r"|\brequire\s*\(\s*['\"]([^'\"]+)['\"]"
)


def package_name(specifier):
    if specifier.startswith((".", "/", "@/")):
        return None
    parts = specifier.split("/")
    return "/".join(parts[:2]) if parts[0].startswith("@") else parts[0]


def imported_packages(source):
    return {
        package
        for match in IMPORT.finditer(source)
        if (package := package_name(next(spec for spec in match.groups() if spec)))
    }


class DependencyManifestTests(unittest.TestCase):
    def test_app_imports_are_declared_dependencies(self):
        manifest = json.loads((ROOT / "package.json").read_text())
        declared = set(manifest.get("dependencies", {})) | set(manifest.get("devDependencies", {}))
        imported = set()
        for directory in (ROOT / "app", ROOT / "components"):
            for source in directory.rglob("*"):
                if source.suffix in {".js", ".jsx", ".ts", ".tsx", ".mjs"}:
                    imported.update(imported_packages(source.read_text()))
        self.assertFalse(imported - declared, f"undeclared app imports: {sorted(imported - declared)}")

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
