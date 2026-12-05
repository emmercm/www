---

title: Optimistic Concurrency Control

---

a.k.a. optimistic locking

e.g., using a monotonically increasing version field in DynamoDB

can't be used with multi-leader or leaderless replication because they cannot guarantee a single up-to-date copy of the data

warning: the additional load from retries may not be good
<!--stackedit_data:
eyJoaXN0b3J5IjpbOTUyNTA4ODMsMTUwNDQ1ODg0OSwyMDA1Nj
k0NDE5XX0=
-->