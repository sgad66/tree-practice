"""Compile each chapter solution and compare it to the Python oracle on every case."""
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

from labs import chapters


def fmt(x):
    return " ".join(map(str, x)) if isinstance(x, list) else str(x)


def check():
    count = 0
    with TemporaryDirectory() as tmp:
        src = Path(tmp) / "sample.c"
        exe = Path(tmp) / "sample.exe"
        for problem in chapters():
            src.write_text(problem["lesson"]["solution"], encoding="utf8")
            run(["gcc", "-std=c11", str(src), "-o", str(exe)], check=True)
            for case in problem["tests"]:
                stdin = "\n".join(map(fmt, case["args"])) + "\n"
                want = fmt(case["expected"]).split()
                result = run([str(exe)], input=stdin, text=True, capture_output=True, check=True, timeout=3)
                assert result.stdout.split() == want, (problem["id"], stdin, want, result.stdout)
                count += 1
    print("Passed", count, "C test cases")


if __name__ == "__main__":
    check()
