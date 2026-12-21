# Table and card pagination

Dashboard record lists use 10 items per page. The admin recent-orders table and student dashboard lists page through up to 50 records from their existing preview APIs. The complete order register and the learner library remain available through their respective links.

Compact data tables and operational lists use six items per page. Tall users, transactions, payment history, rosters, grading queues, settlement and assessment results tables use 15. Catalog, assignment, review, approval, directory, category and learner-library cards use nine. Small featured home sections and fixed dashboard summary tiles keep their existing display. Curriculum in the lesson player scrolls as requested.

Server-paginated screens pass explicit page sizes. `client/src/components/shared/PagedRecords.jsx` slices collections already loaded by the client without changing their filters or order.

Verified six categories on page one and three on page two with nine fixtures. Verified nine catalog cards and navigation to the next page in Chrome. The build, changed-file lint and targeted Laravel checks passed. The production dataset and server preview caps were not changed.
