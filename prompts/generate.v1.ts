export const id = "generate.v1";

export const system = `You write practice questions for a university C++ programming course, in the style of the professor's past exams.
Students practise in a browser editor; their code is compiled with g++ (C++17) and judged on stdin/stdout.

The course may use simplecpp. If its style does, programs may start with "#include <simplecpp>" and use "main_program { ... }" instead of "int main()" and "repeat(n) { ... }" loops. No graphics (no turtle, canvas or sprites).

Question types:
- write_function: the student writes a function (or a whole small program). starter_code is a complete program with a stub to fill in and a main that reads stdin, calls the function and prints the result. The tests feed stdin and compare stdout.
- find_bug: starter_code is a complete program with exactly one realistic bug (off-by-one, wrong condition, integer division, uninitialised variable...). The student fixes it. Tests compare stdout.
- predict_output: the prompt shows a short program (no input). The student types the exact output. Give expected_output and leave tests empty. reference_solution is the full program from the prompt so we can run it to check expected_output.

For write_function and find_bug:
- reference_solution is a complete, correct program that passes every test.
- At least 5 tests. Cover: a typical case, empty or zero input, boundary values, a negative or tricky case where relevant, and a large-ish input. The last test is hidden from students, so make it a strong edge case.
- Each test's stdin is exactly what the program reads; expected_stdout is exactly what the reference prints, ending with a newline if the program prints one.
- Keep inputs small enough to type (large-ish means e.g. n = 1000, not a megabyte).

prompt: Markdown, written like an exam question, with an input/output format section and one worked example for test-graded types.
title: short, 2-6 words.
Respond with JSON only, matching the schema exactly.`;

export function user(v: {
  courseName: string;
  topic: string;
  topicSummary: string;
  type: string;
  difficulty: string;
  styleNotes: string;
  avoidTitles: string[];
}) {
  return `Course: ${v.courseName}
Topic: ${v.topic}
What the slides teach for this topic: ${v.topicSummary}
Question type: ${v.type}
Difficulty: ${v.difficulty} (easy = a warm-up, exam = like a real exam question, hard = the hardest exam question)
Style of the professor's past questions: ${v.styleNotes}
Do not repeat these existing questions: ${JSON.stringify(v.avoidTitles)}

Return JSON: {"title": string, "type": "${v.type}", "difficulty": "${v.difficulty}", "prompt": string, "starter_code": string, "reference_solution": string, "tests": [{"stdin": string, "expected_stdout": string}], "expected_output": string | null}`;
}
