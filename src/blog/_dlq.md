---

title: What is a Dead Letter Queue?

---

Where invalid or unprocessable messages go to be analyzed by hand.

## History

The term "dead letter" comes from postal systems where [dead letter mail](https://en.wikipedia.org/wiki/Dead_letter_mail) is mail that both cannot be delivered to the addressee and cannot be returned to the sender. Undeliverable mail is invalid in some way: it doesn't follow postal regulations, has an incomplete address, or some other reason.

The Smithsonian National Postal Museum as more information about [dead letter offices](https://postalmuseum.si.edu/exhibition/about-postal-operations-administration/dead-letter-office).

## Message queues

Postal mail is often used as an analogy for [message queueing](https://en.wikipedia.org/wiki/Message_queue), you may have even heard of the [inbox and outbox pattern](https://en.wikipedia.org/wiki/Inbox_and_outbox_pattern) before.

Asynchronous message queue systems

With asynchronous message queue systems where there is a single intended receiver, messages that cannot be delivered to or processed by that intended receiver can be routed or moved to a dead letter queue (DLQ). Doing this keeps the message from being consumed again, preventing wasted effort

In an asynchronous message  system, mess



- The message payload exceeds the allowed limit.
- The message payload is invalid, cannot be deserialized, or has the wrong schema.
- The message has been retried its maximum number of times.

## Example: Amazon SQS

With a DLQ enabled, [Amazon SQS](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html) will move messages that reach the visibility timeout a configured number of times to the DLQ. SQS DLQs are the same as any other SQS queue, so you can inspect their messages in the web console or coonsume them programmatically.

```mermaid
sequenceDiagram
    autonumber
    participant Producer
    participant Queue@{type: "queue"}
    participant Consumer
    participant DLQ@{type: "queue"}

    Producer->>Queue: Produces message

    activate Queue
    Queue->>Queue: Made temporarily invisible
    Queue->>Consumer: Consumes message
    Consumer->>Consumer: Fails to process
    Queue->>Queue: Visibility timeout
    deactivate Queue

    activate Queue
    Queue->>Queue: Made temporarily invisible
    Queue->>Consumer: Consumes message
    Consumer->>Consumer: Fails to process
    Queue->>Queue: Visibility timeout

    Queue->>Queue: Max receive count reached
    Queue->>DLQ: Moved
    deactivate Queue
```

Note that there is o

## Additional reading

- Enterprise Integration Patterns: [Dead Letter Channel](https://www.enterpriseintegrationpatterns.com/patterns/messaging/DeadLetterChannel.html)
- AWS: [What is a Dead-Letter Queue (DLQ)?](https://aws.amazon.com/what-is/dead-letter-queue/)
- Confluent: [What is Kafka Dead Letter Queue?](https://www.confluent.io/learn/kafka-dead-letter-queue/#why-use-a-kafka-dead-letter-queue)
- Microsoft Azure: [Overview of Service Bus dead-letter queues](https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-dead-letter-queues#the-dead-letter-queue)
<!--stackedit_data:
eyJoaXN0b3J5IjpbLTE5MTEzMzI4NDEsLTk2NTgwOTQ3NiwtMT
M2OTk5NzA3MiwtMjEzNTY1MTY5NCw0NzU3OTc0NDQsLTE5ODIw
NzA4MjBdfQ==
-->