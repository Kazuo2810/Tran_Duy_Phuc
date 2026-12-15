"""Build portfolio demo data from the four adjacent project checkouts.

From this repository, run: python scripts/build_guest_data.py ..
Use the projects' pinned model dependencies and trusted Git checkouts.
"""
import argparse
from collections import Counter
import json
from pathlib import Path
import runpy
import subprocess
import sys
from types import SimpleNamespace

import joblib
from sklearn.datasets import load_breast_cancer, load_iris


def revision(repo):
    return subprocess.check_output(["git", "-C", str(repo), "rev-parse", "HEAD"], text=True).strip()


def iris_demo(repo):
    model = joblib.load(repo / "models/SVM_RBF/deployment.joblib")
    scaler, svc = (step for _, step in model.steps)
    dataset = load_iris()
    if svc.kernel != "rbf" or list(svc.classes_) != [0, 1, 2]:
        raise ValueError("The browser demo expects the three-class RBF SVC.")
    return {
        "labels": dataset.target_names.tolist(),
        "examples": [dataset.data[dataset.target == i][0].tolist() for i in svc.classes_],
        "mean": scaler.mean_.tolist(),
        "scale": scaler.scale_.tolist(),
        "vectors": svc.support_vectors_.tolist(),
        "counts": svc.n_support_.tolist(),
        "dual": svc.dual_coef_.tolist(),
        "intercept": svc.intercept_.tolist(),
        "gamma": float(svc._gamma),
    }


def wdbc_demo(repo):
    inference = runpy.run_path(str(repo / "app/wdbc.py"))
    state = SimpleNamespace()
    inference["load_models"](state)
    dataset = load_breast_cancer()
    models = {
        "SVM_RBF": "RBF",
        "SVM_LINEAR": "Linear",
        "SVM_POLY": "Polynomial",
        "SVM_SIGMOID": "Sigmoid",
    }
    names = state.metadata["feature_names"]
    samples = []
    for index in (0, 19, 20, 21):
        row = dataset.data[index]
        features = {name: float(value) for name, value in zip(names, row, strict=True)}
        predictions = {}
        for key in models:
            result = inference["run_prediction"](
                SimpleNamespace(features=features), state.models[key], state.model_metadata[key]
            )
            predictions[key] = [result["predicted_class"], result["probability_malignant"]]
        samples.append({
            "row": index + 1,
            "label": int(dataset.target[index]),
            "features": features,
            "predictions": predictions,
        })
    return {"models": models, "samples": samples}


def forecast_demo(repo):
    rows = json.loads((repo / "artifacts/forecast_demo_cases.json").read_text(encoding="utf-8"))
    counts = Counter()
    cases = []
    for row in rows:
        key = (row["station"], row["hours"])
        if counts[key] < 3:
            cases.append(row)
            counts[key] += 1
    return cases


def movies_demo(repo):
    sys.path.insert(0, str(repo))
    from app.recommender import MovieRecommender

    recommender = MovieRecommender()
    return [
        {
            "title": recommender.movie_details(movie_id)["title"],
            "items": [[item["title"], item["genres"]] for item in recommender.recommend_for_movie(movie_id, 5)],
        }
        for movie_id in (1, 47, 260, 318, 356)
    ]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkouts", type=Path)
    root = parser.parse_args().checkouts.resolve()
    projects = {
        "iris": (root / "iris-svm", iris_demo),
        "wdbc": (root / "DA2--breast-cancer-diagnosis-svm", wdbc_demo),
        "forecast": (root / "DA3-air-quality-forecast", forecast_demo),
        "movies": (root / "DA4-movie-recommendation", movies_demo),
    }
    data = {key: build(repo) for key, (repo, build) in projects.items()}
    data["sources"] = {key: revision(repo) for key, (repo, _) in projects.items()}
    output = Path(__file__).resolve().parents[1] / "docs/assets/guest-data.json"
    output.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
