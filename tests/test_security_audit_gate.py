"""Keep the current npm advisory scan in the canonical project gate."""

import ast
import re
import unittest
from pathlib import Path


ROOT = Path(__file__).parents[1]


class DependencyAuditGateTests(unittest.TestCase):
    def test_gate_fails_on_any_npm_vulnerability(self):
        manifest = (ROOT / ".sober" / "updates.toml").read_text()
        match = re.search(r"(?ms)^\[gates\]\s+commands\s*=\s*(\[[^\n]*\])", manifest)
        self.assertIsNotNone(match, "[gates].commands must declare the project gate")
        commands = ast.literal_eval(match.group(1))
        self.assertIn("npm audit --audit-level=low", commands)


if __name__ == "__main__":
    unittest.main()
