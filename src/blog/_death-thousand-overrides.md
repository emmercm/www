---

title: Death by a Thousand Overrides
tags:
- microservices
- reliability

---

The human brain can only remember so much, so don't make it remember configuration overrides.

To make your applications work in different environments (including locally), you have probably externalized its config. Heroku's [Twelve-Factor App](https://12factor.net/config) methodology from 2011 helped popularize this. "External" just means that the values don't live in code and are instead somewhere else, such as [environment variables](https://en.wikipedia.org/wiki/Environment_variable), Kubernetes [ConfigMaps](https://kubernetes.io/docs/concepts/configuration/configmap/) or [Secrets](https://kubernetes.io/docs/concepts/configuration/secret/), [Spring Boot properties files](https://docs.spring.io/spring-boot/how-to/properties-and-configuration.html), or other places.

## Configuration overrides

A few times a year I go looking for configuration overrides for my applications and clean them up. Most of my application configuration gets baked into its Docker image at build time, and most of the dynamic configuration is for secrets and passwords that live outside of any code repository. Because it can take a long time to go through a full CI/CD process, much of the application scaling & configuration can be overridden with runtime configuration (such as environment variables), allowing for quick changes as an incident mitigation step.

For my applications, that runtime configuration (including overrides) doesn't live in the code repository. This separation can increase confusion (for humans _and_ agents) and the time required to debug issues. Some frameworks that allow this kind of runtime configuration to override configuration files include:

- [Spring Boot's properties files](https://docs.spring.io/spring-boot/how-to/properties-and-configuration.html), with values overridden by [environment variables](https://docs.spring.io/spring-boot/reference/features/external-config.html)
- [.NET's `Microsoft.Extensions.Configuration`](https://learn.microsoft.com/en-us/dotnet/core/extensions/configuration)
- [Dynaconf](https://www.dynaconf.com/) (Python)
- [Pydantic Settings](https://pydantic.dev/docs/validation/latest/concepts/pydantic_settings/) (Python)
- [Viper](https://viper.spf13.com/) (Go)
- [Rust's `config` crate](https://docs.rs/config/latest/config/)

## The risk

Long-standing configuration overrides can run some or all of these risks:

- Increased confusion. The split source of truth means that humans (and agents) have to look in two or more places to understand how configuration is being applied in production. This is easy to forget, and it's easy to get wrong.
- Increased debug time. Needing to look in multiple places for configuration values hurts the ability to debug issues quickly, increasing [mean time to recovery (MTTR)](https://en.wikipedia.org/wiki/Mean_time_to_recovery).
- Lack of auditability. Depending on how you configure overrides, they may not have any audit trail such as a Git commit log, so can be difficult or impossible to later know _why_ the override was put in place.

## Override cleanup

Configuration overrides should be considered temporary. They're typically in response to a temporary situation such as a degraded data store or downstream application, a backlog of messages to process, or a pre-scheduled burst of traffic. When the temporary situation ends, the override should be removed.

But it's easy to forget to do that. You can try to remember to create follow-up tickets, but you won't remember every time.

Instead, you should create yourself an automated process to notify your team when an override has existed longer than some time window threshold. When notified, your team should consider if it's still required, and if it is, consider codifying it in your normal application config.
<!--stackedit_data:
eyJoaXN0b3J5IjpbODM0MDAxNjUyLC0yMDkyNjU3MTAwLC0xMz
UzNzk2OSwtMTYzMDAyOTY5MSwtOTIzODUwNzI4LC0xNzg1NTMz
Nzk3LDEwNjcwMzczMDNdfQ==
-->