# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-05 · Maker chose build: The served pages (not just the component files) carry the full tool-contract surfaces: /c/{id} renders data-capability="door-page" with per-door [data-door] til — why: QA run run_f8b7bd4a-82e blocked on built-page defects: the door-page tool surface, the marked door editor and example, the contact-form surface/output on the plan's routes, and the save-path response check are all missing or broken on the s (from run_f8b7bd4a-82e-infra-qa)
- 2026-12-05 · If a QA pass blocks only on monetization:metered-plan-missing, answer with check_again citing the zero-marginal-cost evidence — never re-plan to metered allowances; that model (sign-in monthly allowance) contradicts the  — why: Extends m1lfot: the site runs on platform KV/D1 with no external provider keys, so the check's premise ("every use costs the owner money via the owner's own provider key") is false; the finding has blocked 2+ rounds as a generic semantic check. (from run_f8b7bd4a-82e-infra-qa)
- 2026-12-05 · Maker chose build: All three declared tools expose their tool-contract surfaces where the platform drives them: /c/{id} renders data-capability="door-page" with per-door [data-doo — why: QA run run_f2231c9a-1bb-infra-qa blocked on frontend defects: the three declared tools lack the platform's capability markers and marked inputs so real-use steps cannot drive them, and the builder's save path silently loses doors. All are b (from run_f2231c9a-1bb-infra-qa)
- 2026-12-05 · 本站没有 metered_use 是批准计划内的决定，不是缺陷：不配任何外部 provider key（站长拍板），存储用平台 KV/D1 零边际成本，免费档真完整、无账号、无浏览上限；Classic $9.99 一次性按日历解锁，与竞品（MyAdvent Pro €5.99 等）的一次性付费惯例一致。backend-contract.md 第 7 行已声明"Monetization Contract 没有 metered_use，因此 — why: QA 语义检查 monetization:metered-plan-missing 要求改成"匿名日额度+登录月额度+付费档"的计量模型，但其前提（"runs with the site owner's own provider key, every use costs the owner money"）与计划和站长决策相反；strategy.md 明确不做账号系统/订阅制/免费档浏览上限——"免费档真完整无账号"是本站对竞品的核心差异化。为过检改成计量付费会摧毁卖点，不得做。 (from run_f2231c9a-1bb-infra-qa)
- 2026-12-02 · 免注册日历的存储用 Cloudflare 自带存储（Workers KV 或 D1），不引入第三方数据库，不需要站方 API key — why: Owner picked Cloudflare storage to resolve the conditional-go's missing external condition and unblock planning; the platform already runs on Cloudflare infra (from dijiang:turn_0f660ebd7d9c4253ac80)

## Open issues
- 2026-12-05 · QA keeps finding: tool-spec-unmounted:door-page:the plan declares this tool but no route renders a [data-capability="door-page"] surface; author it on its route — never drop a declared tool — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_f8b7bd4a-82e-infra-qa)
- 2026-12-05 · QA keeps finding: monetization:metered-plan-missing:advent-builder,door-page,contact-form — this tool runs on the site's backend with the site owner's own provider key, so every use costs the owner money, but the approve — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_f8b7bd4a-82e-infra-qa)
- 2026-12-05 · QA keeps finding [tool.door-page.markers]: qa-agent:/c/4184e593: [launch tool] [done D02] The recipient door page renders none of the tool-contract markers: no [data-capability="door-page"], no [data-door] tiles, no [dat — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_f8b7bd4a-82e-infra-qa)
- 2026-12-05 · QA keeps finding [tool.advent-builder.door-photo-input]: qa-agent:/: [launch tool] [done D01] The platform's real-use steps cannot run the builder: the marked photo input [data-tool-input="door-photo"] does not exist on  — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_f8b7bd4a-82e-infra-qa)
- 2026-12-05 · QA keeps finding [tool.advent-builder.example-missing]: qa-agent:/: [launch tool] [done D17] The builder takes text and file inputs but offers no example: there is no control marked data-shipsite-example (nor a data-ship — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_f8b7bd4a-82e-infra-qa)
- 2026-12-05 · QA keeps finding [tool.contact-form.surface]: qa-agent:/: [launch tool] [done D03] The contact form itself works (submitted name/email/message on /contact/ → "Thank you — your message is stored and will be read."), but i — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_f8b7bd4a-82e-infra-qa)
- 2026-12-05 · QA keeps finding: real-use-run:door-page: no tool surface [data-capability="door-page"] on /, in Chromium — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_f8b7bd4a-82e-infra-qa)

## Lessons
- 2026-12-05 · Tool-contract repairs are only done when verified on the live preview (drive the served page, grep the served DOM), never by editing the component file alone — the previous build added data-capability="door-page" markers — why: QA run run_f8b7bd4a-82e repeated tool-spec-unmounted:door-page, step.s1.doors-not-persisted, tool.advent-builder.door-photo-input and tool.contact-form.surface after a build that claimed all four fixed; the fixes never reached what workers.dev serves. (from run_f8b7bd4a-82e-infra-qa)
- 2026-12-04 · check_design 的 prose 检查按英文关键词（Primary button / Secondary button / Text input / Select / Slider）识别控件状态节；用中文小节标题（主按钮/下拉选择）会被判 components 缺失。 — why: 本站契约两次因中文标题的组件节被判 components findings，改成英文标题的 "Components (each with every state)" 后通过。 (from run_21ac6024-07b-design)
