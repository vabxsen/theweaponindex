import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const config = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    ignores: [".next/**", "node_modules/**", "public/**", ".model-cache/**", "next-env.d.ts"],
  },
  {
    rules: {
      "react/no-unknown-property": "off",
    },
  },
];

export default config;
