# Insights scope

[Insights #156](https://trello.com/c/IAZHKulE/156-insights-on-learners-courses-quizzes-outcomes-reports-etc) is blocked. The card names learner, course, quiz, outcome and report insights. It has no description, checklist, role assignment for page access, or acceptance criteria.

The Figma [Admin analytics and reports frame](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU?node-id=16-1343) illustrates an admin platform overview. The [admin dashboard API](project-memory/step-5-admin-dashboard.md) supplies platform totals and recent records, and the [instructor dashboard API](project-memory/step-5-instructor-dashboard.md) supplies owner-scoped activity. These are separate role-specific contracts. The card does not establish which view, if either, belongs to #156.

Confirm the intended audience and route, metric definitions and date ranges, any drill-down or export requirements, the authorized endpoints, and whether the card shares a screen with the existing admin or instructor dashboard work. No Insights route or calculated metrics were added. Test cases can be defined once the role and acceptance criteria are agreed.

The 2026-12-19 review confirmed that the latest main tree adds no Insights endpoint. Existing dashboard and reporting endpoints still supply role-specific source data. The Trello connector could not read the card to verify updated criteria. [Integration report](moutasem-main-integration.md)
