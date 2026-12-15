"""Export aggregate counts for the original Student Performance holdout.

Usage: python lights/build.py ../Student-Performance-Analysis
The argument must be a trusted local checkout. This script imports its evaluate.py.
"""

import argparse
import importlib.util
import json
from math import ceil
from pathlib import Path

import numpy as np


OUTPUT = Path(__file__).with_name("bins.json")


def aggregate(predictions, grades):
    """One row per rounded prediction: tenths of a grade, passes, failures."""
    if len(predictions) != len(grades) or not np.isfinite(predictions).all():
        raise ValueError("Expected one finite prediction per held-out grade.")
    scores = np.rint(np.asarray(predictions) * 10).astype(int)
    bins = {}
    for score, grade in zip(scores, grades):
        counts = bins.setdefault(int(score), [0, 0])
        counts[int(grade < 10)] += 1
    return [[score, *bins[score]] for score in sorted(bins)]


def holdout(model, x, y):
    """Use the majority baseline's split, independent of the five-fold analysis."""
    order = np.random.RandomState(42).permutation(len(y))
    test, train = np.split(order, [ceil(len(y) * 0.2)])
    penalty = model.tune(x[train], y[train], seed=2026)
    predictions = model.ridge_predict(x[train], y[train], x[test], penalty)
    return aggregate(predictions, y[test])


def build(source):
    spec = importlib.util.spec_from_file_location("student_evaluation", source / "evaluate.py")
    model = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(model)
    x, y = model.load_data(source / "student_performance.csv")
    if model.FEATURES != ("studytime", "traveltime", "failures") or x.shape != (649, 3):
        raise ValueError("Expected the three-feature UCI Portuguese course sample.")
    return holdout(model, x, y)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Student-Performance-Analysis directory")
    bins = build(parser.parse_args().source)
    OUTPUT.write_bytes((json.dumps(bins, separators=(",", ":")) + "\n").encode("ascii"))
    print(f"Wrote {len(bins)} aggregate score bins to {OUTPUT.name}")


if __name__ == "__main__":
    main()
