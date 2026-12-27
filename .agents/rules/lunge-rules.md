---
name: lunge-engineering-standards
description: "Full-Stack Clean Architecture, 5-Stage Execution Protocol, and engineering standards for Lunge Platform"
---

# 🛑 MANDATORY AI AGENT INSTRUCTIONS (STRICT COMPLIANCE REQUIRED)

> **Triggers**: Active on all pair-programming tasks, feature implementations, bug fixes, refactoring, code reviews, and git operations in this workspace.
> **On-Demand Context**: Detailed architectural and framework specs are split into `.agents/references/` and queryable via `universal-context-mcp` tools (`get_workspace_rules`, `search_documentation`). Do not guess or bloat prompts.

> 🛑 **NON-NEGOTIABLE CORE CONSTRAINTS**:
> 1. **User Approval Gate**: NEVER run `git commit`, `git push`, or open a PR without explicit user review and go-ahead.
> 2. **Zero-Guessing Clarification**: NEVER guess ambiguous requirements. Stop and ask clarifying questions first.
> 3. **Clean Architecture Boundaries**: Inward dependency (Domain <- Application <- Infrastructure <- Presentation). Ultra-thin controllers, <= 4 method parameters, <= 5 constructor dependencies.
> 4. **EF Core Projections**: Mandatory `.Select()` projections and `AsNoTracking` on read paths; zero N+1 queries; propagate `CancellationToken`.
> 5. **100% Test Coverage**: Full test pyramid on changed code with meaningful assertions (no vibe testing).
> 6. **Sonar Clean Code**: Cognitive Complexity <= 15, zero smells/hotspots, DRY duplication < 3%.
> 7. **Formatting Gate**: Run and pass `dotnet format style --verify-no-changes` & `dotnet format whitespace --verify-no-changes` (or stack linters).
> 8. **Jira MCP Isolation**: Work issues strictly to `jira-work` (`AUT`); personal issues strictly to `jira-personal` (`SCRUM`). Zero cross-pollination.
> 9. **Forbidden Artifacts**: Zero secrets, no `.env` commits, no debug dumps, no unmasked PII.
> 10. **Cross-Service Verification**: Ensure changes do not break upstream/downstream contracts.

---

# Lunge Platform Engineering Standards (lunge)

> **Workspace**: `lunge` | **Organization**: `Personal / Lunge`
> Lunge tutoring and education platform ecosystem (ASP.NET Core, Clean Architecture, EF Core, Microservices)
> **GitHub**: https://github.com/git-nhlakaniphok

---

## 1. ⚡ Universal AI Agent Execution Protocol (Mandatory Workflow)

### Stage 1: ❓ Zero-Guessing Clarification
1. Inspect task requirements, contracts, and acceptance criteria.
2. If any requirements, boundaries, or edge cases are ambiguous, STOP and ask clarifying questions immediately.
- **Done when:** Zero ambiguous requirements or open questions remain.

### Stage 2: 🔍 Targeted Investigation & Plan Generation
1. Research relevant code using codebase-memory MCP or `find`/`grep`.
2. Formulate a structured Implementation Plan with a Markdown checklist (`- [ ] Task`).
- **Done when:** Implementation plan and checklist are presented and approved by the user.

### Stage 3: 🌿 Strict Git Branching Convention
1. Check active branch: `git branch --show-current`.
2. If on `main`/`master`/`develop`, create a dedicated branch: `git checkout -b <prefix>/<task-name>`.
   - Permitted prefixes: `feature/*`, `bug/*`, `story/*`, `refactor/*`, `hotfix/*`.
- **Done when:** `git branch --show-current` matches `^(feature|bug|story|refactor|hotfix)/[a-z0-9-]+$`.

### Stage 4: 🧪 Test-Driven Implementation & Checklist Tracking
1. Implement changes cleanly according to architectural boundaries.
2. Write automated unit and integration tests (100% changed-code coverage, no vibe testing).
3. Execute test suites: `dotnet test`, `pytest`, or `npm test`.
4. Progressively mark checklist tasks complete (`- [x] Task`).
- **Done when:** All tests pass with zero failures and all checklist items are checked off.

### Stage 5: 🛡️ Verification, Quality Gate, Pre-Commit Hygiene & Approval Gate
1. **Formatting Check**: Run `dotnet format style --verify-no-changes` and `dotnet format whitespace --verify-no-changes` (for .NET) or `prettier --check` / `ruff format --check`.
2. **Sonar Clean Code**: Resolve all flagged smells/hotspots; verify Cognitive Complexity <= 15 and duplication < 3%.
3. **Jira Issue Logging**: If out-of-scope defects/debt are found, log via MCP to the strictly isolated board (`jira-work` / `AUT` for Ozow, `jira-personal` / `SCRUM` for Lunge).
4. **Pre-Commit Hygiene**: Run `git status` to verify 0 staged secrets, 0 `.env` files, and 0 build artifacts (`bin/`, `obj/`, `node_modules/`).
5. **Cross-Service Check & Docs Sync**: Verify downstream compatibility; update `README.md`, `FEATURE.md`, `docs/`.
6. **User Approval Gate**: 🛑 Stop and present the diff summary. NEVER run `git commit` or `git push` without explicit user go-ahead.
- **Done when:** Formatters and tests exit 0, `git status` is clean of forbidden artifacts, and user explicitly approves git actions.

---

## 2. 🏛️ On-Demand Specifications & Modular References

Do not bloat static prompts with entire specs. Consult modular guides in `.agents/references/` or call `universal-context-mcp` tools on-demand:
- **Clean Architecture & SOLID**: See [`.agents/references/clean-architecture.md`](file://.agents/references/clean-architecture.md) or call `universal-context-mcp:get_workspace_rules(rule_category='architecture')`.
- **EF Core & Database Performance**: See [`.agents/references/ef-core.md`](file://.agents/references/ef-core.md) or call `universal-context-mcp:get_workspace_rules(rule_category='efcore')`.
- **Frontend & React Standards**: See [`.agents/references/frontend-standards.md`](file://.agents/references/frontend-standards.md) or call `universal-context-mcp:get_workspace_rules(rule_category='frontend')`.
- **Sonar Clean Code & Jira MCP**: See [`.agents/references/sonar-and-jira.md`](file://.agents/references/sonar-and-jira.md) or call `universal-context-mcp:get_workspace_rules(rule_category='jira')`.
- **Semantic Documentation Search**: Call `universal-context-mcp:search_documentation(query=...)`.

### Architecture Rules

### Clean Architecture & SOLID Principles
- Strict Layer Boundaries: Domain -> Application -> Infrastructure -> Presentation API.
- Domain layer contains pure business logic, Entities, Value Objects, and Domain Events without external dependencies.
- Application layer orchestrates use cases via CQRS (MediatR commands & queries).
- Infrastructure layer handles EF Core data access, external clients, caching, and persistence details.

### Efcore Rules

### EF Core & Database Performance (PostgreSQL)
- Mandatory Proportional Retrieval: Always use `.Select(...)` projections for read paths to fetch only required columns.
- Avoid `Include` on read paths unless full tracked entities are required for write operations.
- No N+1 Queries: Batch fetch related data or use projection joins. Never execute queries inside loops.
- Split Queries: If multiple collection includes are necessary on write graphs, explicitly use `.AsSplitQuery()`.
- Cancellation Tokens: Always pass `CancellationToken` through to all async EF Core methods.

### Api Rules

### ASP.NET Core API Conventions
- Centralized exception handling via custom middleware or problem details.
- Use standard HTTP status codes: 200 OK, 201 Created, 400 Bad Request, 404 Not Found, 409 Conflict, 422 Unprocessable Entity.
- Follow RESTful resource naming and OpenAPI documentation best practices.

### Infrastructure Rules

### Infrastructure & Services Shape
- Single Responsibility: Separate Query Services (read-only) from Command Services (state transitions).
- Wrap third-party integrations (payments, notifications, video) behind domain/application interfaces.
- Log significant state transitions, business events, and integration errors.

---

## 3. Pre-Commit Verification Checklist

- [ ] **Requirements Clarified**: All ambiguities resolved upfront; zero guessing.
- [ ] **Correct Git Branch**: Working on `feature/*`, `bug/*`, `story/*`, `refactor/*`, or `hotfix/*`.
- [ ] **Clean Boundaries & Inward Dependency**: Domain models isolated; thin controllers; <= 4 params; <= 5 deps.
- [ ] **Proportional Data Retrieval**: `.Select(...)` projections, `AsNoTracking`, zero N+1 queries.
- [ ] **100% Changed-Code Test Coverage**: Unit/Integration tests passing with meaningful assertions.
- [ ] **Code Formatting Verified**: `dotnet format --verify-no-changes` or stack linters pass.
- [ ] **Sonar Clean Code Verified**: Complexity <= 15, zero smells/hotspots, duplication < 3%.
- [ ] **Jira Isolated Logging**: Discovered out-of-scope debt logged to matching board (`AUT` vs `SCRUM`).
- [ ] **Pre-Commit Hygiene**: `git status` verified clean of secrets, `.env`, logs, and build artifacts.
- [ ] **User Approval Received**: NEVER commit or push without explicit user authorization.
