---

title: Why Not Retry Forever?

---

If there is no difference between retrying a request for 10 minutes and 10 hours, why wouldn't you retry it for 10 days or longer?

Why would your event consumer only retry for 10 minutes if it could retry for days without causing a correctness problem?

(A reason why you might not is retries might block the head of the queue)
<!--stackedit_data:
eyJoaXN0b3J5IjpbODA0NDQzMjE3LDI5MTAzOTYzOSw1ODU1OD
AyNTddfQ==
-->