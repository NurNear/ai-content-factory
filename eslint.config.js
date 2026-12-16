import ts from "typescript-eslint";
export default [
  {
    ignores: ["dist/**", ".node_modules-step3/**", "coverage/**", "secrets/**"],
  },
  ...ts.configs.recommended,
];
