---

title: How Do You Know It Worked?
tags:
- fundamentals
- observability
- testing

---

...and other questions to ask when you're rolling out a change

I recently completed a migration project at work where my team was taking over and consolidating the responsibility of some data processing. Many different teams were ingesting and processing similar data from different sources in different applications, leading to poor traceability and [observability](/blog/tag/observability). The upstream team responsible for data ingestion also wanted to modernize their pipeline, so we worked together to define new, clearer boundaries between our systems.

After months of
<!--stackedit_data:
eyJoaXN0b3J5IjpbODM4MDgzMTgzLC0xODc1MzczMzk1LDEyMT
QzMjk2MzZdfQ==
-->