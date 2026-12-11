# Benchmarking & Evaluation Layer

An AI-powered data analysis agent with a structured evaluation layer for inspecting datasets, answering natural-language questions, and validating the reliability of analytical outputs.

## Overview

This project explores how AI agents can perform data analysis while making their reasoning, evidence, and outputs easier to inspect and evaluate.

The system combines a data analysis workflow with an evaluation framework that examines whether an agent's answers are numerically correct, grounded in the supplied dataset, methodologically appropriate, complete, and free from unsupported claims.

The repository also includes **EVAL//LAB**, a browser-based showcase for exploring agent behavior, traces, evaluation results, and benchmark examples.

## Key Components

### 1. Data Analysis Agent

The agent accepts a CSV dataset and a natural-language question, then works through an analytical pipeline:

- Dataset inspection and profiling.
- Question interpretation and analytical planning.
- Python-based analysis generation.
- Restricted execution and validation.
- Natural-language answers supported by numerical evidence.
- Structured execution traces for inspection.

### 2. Evaluation Framework

The evaluation layer examines analytical outputs across five dimensions:

| Dimension | What it evaluates |
|---|---|
| Numerical correctness | Whether reported values are correct |
| Data grounding | Whether claims are supported by the dataset |
| Method correctness | Whether the analytical approach is appropriate |
| Completeness | Whether the response addresses the question |
| Hallucination-free responses | Whether unsupported claims are avoided |

The framework also supports structured trace inspection, provenance checks, and validation of analytical claims.

### 3. EVAL//LAB

EVAL//LAB is the static web interface for exploring the project.

It provides:

- Agent overview and demonstrations.
- Trace Explorer.
- Evaluation results.
- Benchmark comparisons.
- System architecture.

**Live showcase:**  
[Open EVAL//LAB](https://aayushx9.github.io/benchmarking-evaluation-layer/)

**Data Analysis Agent showcase:**  
[Explore the Data Analysis Agent](https://aayushx9.github.io/benchmarking-evaluation-layer/data-analysis-agent/)

## Repository Structure

```text
benchmarking-evaluation-layer/
│
├── docs/
│   ├── index.html
│   ├── assets/
│   └── data-analysis-agent/
│       ├── index.html
│       ├── app.js
│       ├── showcase.js
│       └── assets/
│
├── src/
├── benchmark/
├── data/
├── evaluations/
├── examples/
├── tests/
│
├── evaluate.py
├── run_agent.py
├── requirements.txt
├── LEARNING_LOG.md
└── README.md
```

The `docs/` directory contains the static GitHub Pages experience. The Python source, datasets, benchmarks, and evaluation artifacts remain separate from the published frontend.

## Running Locally

### Requirements

- Python 3.10+
- pip

### Installation

```bash
git clone https://github.com/Aayushx9/benchmarking-evaluation-layer.git
cd benchmarking-evaluation-layer

pip install -r requirements.txt
```

### Run the Agent

```bash
python run_agent.py
```

For available command-line options and evaluation workflows, refer to the project scripts and documentation.

### Run Tests

```bash
pytest
```

## Evaluation and Benchmarking

The repository includes benchmark cases and evaluation artifacts for examining the behavior of the agent.

Benchmark results should be interpreted in the context of the current test cases and evaluation criteria. They are useful for measuring consistency and identifying failure modes, but should not be treated as proof of general performance across arbitrary datasets or questions.

## Deployment

The frontend is hosted through GitHub Pages using the `docs/` directory on the `main` branch.

The published interface is static. It displays bundled demonstrations and evaluation artifacts; it does not run the Python backend or execute arbitrary user questions on GitHub Pages.

## Project Focus

This project focuses on building analytical agents whose outputs are not only useful, but also inspectable and verifiable.

The central idea is simple: **an analytical answer should be accompanied by evidence that makes it possible to understand and evaluate how that answer was produced.**

---

**Repository:** [Aayushx9/benchmarking-evaluation-layer](https://github.com/Aayushx9/benchmarking-evaluation-layer)  
**Live Demo:** [EVAL//LAB](https://aayushx9.github.io/benchmarking-evaluation-layer/)
