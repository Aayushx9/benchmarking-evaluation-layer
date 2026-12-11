# Data Analysis Agent showcase

This page is the standalone product view for the CSV Data Analysis Agent. It lives at `docs/data-analysis-agent/` and reads the existing sanitized bundle at `docs/data/demo-bundle.v1.json`. The bundle is the source of every displayed example, score, status, trace, and benchmark result.

## Preview locally

From the project root, serve the existing `docs/` directory:

```powershell
python -m http.server 8000 --directory docs
```

Open `http://localhost:8000/data-analysis-agent/`. The page uses browser JavaScript to render the saved bundle and supports trace JSON Pointer inspection; it does not execute Python or evaluate new questions.

## Run the Python agent and evaluator

Use the project’s documented Python 3.12 virtual environment:

```powershell
& ".venv\Scripts\python.exe" run_agent.py data\sample_eval_results.csv "Which model has the highest average accuracy?"
& ".venv\Scripts\python.exe" evaluate.py traces\<trace-file>.json --dataset data\sample_eval_results.csv
```

Without `OPENAI_API_KEY`, the agent uses its deterministic offline reasoner. The evaluator can independently verify a v2 dataset manifest only when the caller supplies the CSV. It never executes code from a trace; calculation verification uses its supported static-operation subset.

## System and traces

`src/inspector.py` loads the CSV bytes and summarizes its schema. `src/llm_backend.py` optionally plans an analysis; `src/reasoner.py` is the offline fallback. `src/codegen.py` creates pandas code, `src/executor.py` validates and runs it in a restricted namespace, `src/agent.py` formats an answer from the result, and `src/trace.py` saves a JSON trace. The executor’s AST checks are safeguards, not a hardened sandbox.

New traces use schema v2.0 and include a dataset manifest, execution result, numerical evidence, structured claims, and result-path references. Legacy aliases remain for compatibility. The evaluator reports trace validation, dataset identity, evidence support, calculation verification, five dimension scores, and the PASS decision separately.

The five dimensions are numerical correctness, data grounding, method correctness, completeness, and hallucination-free scoring. The existing PASS policy requires overall score ≥ 0.70, numerical correctness ≥ 0.50, and hallucination-free ≥ 0.50.

## Benchmark and limitations

The showcase reports the current eight-case constructed benchmark and the preserved historical baseline separately. These examples are based on two existing traces and have rule-assigned labels; they are not a human-validated estimate of general evaluator reliability. The current set has 1.00 dimension accuracy, 4/8 case-level agreement, and 37/40 expected score-range matches. Four expected failures still pass the unchanged case-level policy.

See the repository `README.md`, `examples/sample_questions.md`, and `scripts/SITE_DATA_BUNDLE.md` for full setup, trace, benchmark, and bundle documentation.
