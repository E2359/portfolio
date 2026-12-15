"""Run python lights/test_build.py ../Student-Performance-Analysis for all checks."""

import json
import sys
import unittest
from pathlib import Path
from unittest.mock import Mock

import numpy as np

if __package__:
    from . import build
else:
    import build


SOURCE = Path(__file__).resolve().parents[2] / "Student-Performance-Analysis"


class ExportTests(unittest.TestCase):
    def test_round_then_group(self):
        grades = [9, 10, 11, 6]
        scores = [11.06, 10.03, 11.11, 9.98]
        self.assertEqual(build.aggregate(scores, grades), [[100, 1, 1], [111, 1, 1]])

    def test_tuning_and_fit_see_only_training_rows(self):
        ids = np.arange(649)
        x = np.column_stack((ids, ids, ids))
        y = ids % 21
        test, train = np.split(np.random.RandomState(42).permutation(649), [130])
        model = Mock()
        model.tune.return_value = 10.0
        model.ridge_predict.return_value = np.full(130, 10.2)
        build.holdout(model, x, y)
        for method in (model.tune, model.ridge_predict):
            method.assert_called_once()
            np.testing.assert_array_equal(method.call_args.args[0], x[train])
            np.testing.assert_array_equal(method.call_args.args[1], y[train])
        self.assertEqual(model.tune.call_args.kwargs["seed"], 2026)
        np.testing.assert_array_equal(model.ridge_predict.call_args.args[2], x[test])
        self.assertEqual(model.ridge_predict.call_args.args[3], 10.0)

    def test_published_counts(self):
        bins = json.loads(build.OUTPUT.read_bytes())
        self.assertEqual(len(bins), 24)
        scores, passed, failed = zip(*bins)
        self.assertEqual(list(scores), sorted(set(scores)))
        self.assertEqual((sum(passed), sum(failed)), (115, 15))
        self.assertTrue(all(type(x) is int and x >= 0 for row in bins for x in row))
        flagged = [row for row in bins if row[0] < 100]
        self.assertEqual(sum(p for _, p, _ in flagged), 6)
        self.assertEqual(sum(f for _, _, f in flagged), 6)

    def test_rebuild_matches_published_bins(self):
        if not SOURCE.is_dir():
            self.skipTest("Pass a local Student-Performance-Analysis directory for this check.")
        expected = json.loads(build.OUTPUT.read_bytes())
        self.assertEqual(build.build(SOURCE), expected)
        self.assertEqual(build.build(SOURCE), expected)


if __name__ == "__main__":
    if len(sys.argv) > 1 and not sys.argv[1].startswith("-"):
        SOURCE = Path(sys.argv.pop(1))
        if not SOURCE.is_dir():
            raise SystemExit(f"Missing source directory: {SOURCE}")
    unittest.main()
