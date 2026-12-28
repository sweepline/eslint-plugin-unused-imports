import { RuleTester } from "eslint";
import casesJS from "./cases-js";
import casesTS from "./cases-ts";
import { describe } from "vitest";
import { createRuleWithPredicate, unusedImportsPredicate } from "../rules/predicates";
import { getESLintBaseRule } from "../rules/load-rule";

// Reported because of the name, but the import is used
const casesUsedIgnored = {
    valid: [],
    invalid: [
        {
            code: `
import _a, { b } from "./utils";
_a(b);
`,
            options: [{ varsIgnorePattern: "^_", reportUsedIgnorePattern: true }],
            errors: [{ messageId: "usedIgnoredVar" }],
            output: null,
        },
    ],
};

/** Add what a base rule needs to the cases */
function prepareCases(name: string, { valid, invalid }: typeof casesJS) {
    return {
        // typescript-eslint v5 checks arguments with an API which ESLint 9 removed
        valid: valid.map((testCase) =>
            name === "typescript-eslint v5"
                ? { ...testCase, options: [{ args: "none" }] }
                : testCase,
        ),
        // The rule of ESLint has a suggestion for each unused variable
        invalid: invalid.map((testCase) =>
            name === "eslint"
                ? {
                      ...testCase,
                      errors: testCase.errors.map((message) => ({ message, suggestions: 1 as any })),
                  }
                : testCase,
        ),
    };
}

const parsers = [
    {
        name: "eslint",
        parser: undefined,
        rule: getESLintBaseRule(),
    },
    {
        name: "typescript-eslint v8",
        parser: await import("@typescript-eslint/parser").then((r) => r.default),
        rule: await import("@typescript-eslint/eslint-plugin").then(
            (r) => r.rules["no-unused-vars"],
        ),
    },
    {
        name: "typescript-eslint v7",
        parser: await import("@typescript-eslint-v7/parser").then((r) => r.default),
        rule: await import("@typescript-eslint-v7/eslint-plugin").then(
            (r) => r.rules["no-unused-vars"],
        ),
    },
    {
        name: "typescript-eslint v6",
        parser: await import("@typescript-eslint-v6/parser").then((r) => r.default),
        rule: await import("@typescript-eslint-v6/eslint-plugin").then(
            (r) => r.rules["no-unused-vars"],
        ),
    },
    {
        name: "typescript-eslint v5",
        parser: await import("@typescript-eslint-v5/parser").then((r) => r.default),
        rule: await import("@typescript-eslint-v5/eslint-plugin").then(
            (r) => r.rules["no-unused-vars"],
        ),
    },
];

describe("no-unused-imports", () => {
    for (const { name, parser, rule: baseRule } of parsers) {
        describe(`with ${name}`, () => {
            const ruleTester = new RuleTester({
                languageOptions: {
                    parser,
                    ecmaVersion: 2015,
                    sourceType: "module",
                },
            });

            const rule = createRuleWithPredicate(
                "no-unused-imports",
                baseRule,
                unusedImportsPredicate,
            );

            ruleTester.run("no-unused-imports", rule, prepareCases(name, casesJS));

            if (name !== "eslint") {
                ruleTester.run("no-unused-imports", rule, prepareCases(name, casesTS));
            }

            // Versions which have the option
            if (name === "eslint" || name === "typescript-eslint v8") {
                ruleTester.run("no-unused-imports", rule, casesUsedIgnored);
            }
        });
    }
});
