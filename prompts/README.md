# Prompts

Every AI prompt Percy sends lives here, one file per job, versioned in the file name.
Code imports them through `index.ts`; prompts are never inlined anywhere else.

To change a prompt, copy it to the next version (`feedback.v2.ts`), edit, and point `index.ts` at it.
The version id goes into Sentry spans (`percy.prompt`) so traces show which prompt produced what.
