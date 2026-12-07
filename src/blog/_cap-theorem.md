---

title: "The CAP Theorem: What It Is And Isn't"
tags:
- databases
- fundamentals
- reliability

---

TODO: subtitle

## History

The CAP theorem is largely attributed to [Eric A. Brewer](https://en.wikipedia.org/wiki/Eric_Brewer_(scientist)), a highly tenured professor at UC Berkeley.

The theorem first appeared in an article titled "[Harvest, Yield, and Scalable Tolerant Systems](https://users.ece.cmu.edu/~adrian/731-sp04/readings/FB-cap.pdf)" in "[HOTOS '99: Proceedings of the The Seventh Workshop on Hot Topics in Operating Systems](https://dl.acm.org/doi/proceedings/10.5555/822076)" in March 1999, with Armando Fox as a co-author. The exact quote was:

> Strong Consistency, High Availability, Partition-resilience: Pick at most 2.

Brewer gave a keynote titled "[Towards Robust Distributed Systems](https://sites.cs.ucsb.edu/~rich/class/cs293b-cloud/papers/Brewer_podc_keynote_2000.pdf)" at "[ACM Symposium on Principles of Distributed Computing](https://www.podc.org/)" (PODC) in July 2000 where it was rephrased slightly:

> You can have at most two of [consistency, availability, or tolerance to network partitions] for any shared-data system

Seth Gilbert and Nancy Lynch wrote a formal proof titled "[Brewer’s Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services](https://users.ece.cmu.edu/~adrian/731-sp04/readings/GL-cap.pdf)" in "[ACM SIGACT News, Volume 33, Issue 2](https://dl.acm.org/toc/sigact/2002/33/2)" June 2002 which paraphrased the quote from the keynote:

> it is impossible for a web service to provide the following three guarantees: consistency, availability, and partition-

## Definition of "consistency"

Eric Brewer and Armando Fox's article "Harvest, Yield, and Scalable Tolerant Systems" in "HOTOS '99: Proceedings of the The Seventh Workshop on Hot Topics in Operating Systems"

> strong consistency means single-copy ACID [13] consistency

(linearizability)

## Definition of "availability"

## What it is

## What it isn't

- You can't choose when network partitions happen
<!--stackedit_data:
eyJoaXN0b3J5IjpbMjEzMzI1MDc0LC0yMjEwNDY5NjldfQ==
-->