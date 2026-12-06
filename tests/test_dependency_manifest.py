"""Guard direct app imports against packages missing from the committed manifest."""

import json
import re
import unittest
from pathlib import Path


ROOT = Path(__file__).parents[1]
IMPORT = re.compile(r"\bfrom\s+['\"]([^'\"]+)['\"]")


def package_name(specifier):
    if specifier.startswith((".", "/", "@/")):
        return None
    parts = specifier.split("/")
    return "/".join(parts[:2]) if parts[0].startswith("@") else parts[0]


class DependencyManifestTests(unittest.TestCase):
    def test_app_imports_are_declared_dependencies(self):
        manifest = json.loads((ROOT / "package.json").read_text())
        declared = set(manifest.get("dependencies", {})) | set(manifest.get("devDependencies", {}))
        imported = set()
        for directory in (ROOT / "app", ROOT / "components"):
            for source in directory.rglob("*"):
                if source.suffix in {".js", ".jsx", ".ts", ".tsx", ".mjs"}:
                    imported.update(
                        name for name in (package_name(match) for match in IMPORT.findall(source.read_text()))
                        if name
                    )
        self.assertFalse(imported - declared, f"undeclared app imports: {sorted(imported - declared)}")


if __name__ == "__main__":
    unittest.main()
