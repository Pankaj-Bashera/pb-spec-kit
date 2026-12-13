# Project Constitution

## 1. Core Architecture & Tech Stack
- **Language / Runtime:** Node.js 18 or newer using ECMAScript modules (`"type": "module"` in `package.json`).
- **Frameworks & Libraries:** Use the built-in `node:http` server in `src/server.js`; no external dependencies are currently declared.
- **Storage / Infrastructure:** The demo uses in-process memory for rate-limit state. No external datastore or shared infrastructure is configured.

## 2. Engineering Standards
- **Code Style:** Follow the conventions of the selected language and existing project files.
- **Error Handling:** Make failures explicit and avoid silently treating errors as success.
- **Testing:** Add focused automated tests for behavior introduced or changed, including relevant edge cases. Run the suite with `npm test`, which invokes Node's built-in `node --test` runner.

## 3. Non-Negotiable Constraints
- **Security:** Validate untrusted input and avoid exposing secrets or sensitive data.
- **Performance:** Do not introduce unbounded work on request paths; define measurable targets when requirements depend on them.
- **Out of Bounds:** Do not choose a framework, dependency, or infrastructure that is unsupported by project evidence without confirmation.

## 4. Governance
All specifications, plans, and implementations MUST comply with this constitution. Any deviation requires an explicit amendment approved by the user before implementation.
