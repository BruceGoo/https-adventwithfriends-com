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
- 2026-12-05 · Maker chose build: All three declared tools expose their tool-contract surfaces where the platform drives them: /c/{id} renders data-capability="door-page" with per-door [data-doo — why: QA run run_f2231c9a-1bb-infra-qa blocked on frontend defects: the three declared tools lack the platform's capability markers and marked inputs so real-use steps cannot drive them, and the builder's save path silently loses doors. All are b (from run_f2231c9a-1bb-infra-qa)
- 2026-12-05 · 本站没有 metered_use 是批准计划内的决定，不是缺陷：不配任何外部 provider key（站长拍板），存储用平台 KV/D1 零边际成本，免费档真完整、无账号、无浏览上限；Classic $9.99 一次性按日历解锁，与竞品（MyAdvent Pro €5.99 等）的一次性付费惯例一致。backend-contract.md 第 7 行已声明"Monetization Contract 没有 metered_use，因此 — why: QA 语义检查 monetization:metered-plan-missing 要求改成"匿名日额度+登录月额度+付费档"的计量模型，但其前提（"runs with the site owner's own provider key, every use costs the owner money"）与计划和站长决策相反；strategy.md 明确不做账号系统/订阅制/免费档浏览上限——"免费档真完整无账号"是本站对竞品的核心差异化。为过检改成计量付费会摧毁卖点，不得做。 (from run_f2231c9a-1bb-infra-qa)
- 2026-12-02 · 免注册日历的存储用 Cloudflare 自带存储（Workers KV 或 D1），不引入第三方数据库，不需要站方 API key — why: Owner picked Cloudflare storage to resolve the conditional-go's missing external condition and unblock planning; the platform already runs on Cloudflare infra (from dijiang:turn_0f660ebd7d9c4253ac80)

## Open issues
_(none yet)_

## Lessons
- 2026-12-04 · check_design 的 prose 检查按英文关键词（Primary button / Secondary button / Text input / Select / Slider）识别控件状态节；用中文小节标题（主按钮/下拉选择）会被判 components 缺失。 — why: 本站契约两次因中文标题的组件节被判 components findings，改成英文标题的 "Components (each with every state)" 后通过。 (from run_21ac6024-07b-design)
