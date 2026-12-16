---

title: Death By A Thousand Overrides

---

The human brain can only remember so much, so don't make it remember overrides.

To make your applications work in different environments (including locally), you have probably externalized its config. Heroku's [Twelve-Factor App](https://12factor.net/config) methodology helped popularize this. "External" just means that the values don't live in code and are instead somewhere else, such as environment variables, [Spring Boot properties files

A few times a year I go looking for configuration overrides for my services and clean them up. Most of my service configuration gets baked into its Docker image at build time, most of the dynamic configuration is for secrets and passwords that live outside of any code repository. Because it can take a long time to go through a full CI/CD process, much of the service scaling & configuration can be overridden with runtime configuration (such as environment variables), allowing for quick changes as an incident mitigation step.

But for my services, that runtime configuration doesn't live in the code repository.

- Scale overrides
- Env var / dynamic config overrides
<!--stackedit_data:
eyJoaXN0b3J5IjpbMTA5NzIyNTMxNywtMTc4NTUzMzc5NywxMD
Y3MDM3MzAzXX0=
-->