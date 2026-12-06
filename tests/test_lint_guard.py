"""Regression guard: the configured repository lint command must stay clean."""

import subprocess
import unittest
from pathlib import Path


ROOT = Path(__file__).parents[1]


class LintGuardTests(unittest.TestCase):
    def test_next_lint_passes(self):
        result = subprocess.run(
            ["npm", "run", "lint"], capture_output=True, text=True, cwd=ROOT, timeout=120
        )
        output = result.stdout + result.stderr
        self.assertEqual(result.returncode, 0, output)
        self.assertNotIn("warning", output.lower(), output)


if __name__ == "__main__":
    unittest.main()
