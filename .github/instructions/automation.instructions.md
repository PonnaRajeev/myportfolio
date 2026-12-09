---
schemaVersion: "2.0.0"
governanceModel: "ECAF-v8-Automation"
classification: "Domain-Specific Technical Standard"
applyTo:
  - "**/ansible/**"
  - "**/playbooks/**/*.yml"
  - "**/roles/**"
  - "**/*.pp"
  - "**/recipes/**/*.rb"
  - "**/salt/**/*.sls"
enforcementLevel: "Strict Blocking"
---

# Enterprise Automation & Configuration Management Standard

## 1. Purpose & Scope
This standard enforces architectural consistency across Ansible, Puppet, Chef, SaltStack, and Rundeck. It ensures state convergence, deterministic execution, and automated credential separation.

## 2. Core Automation Tenets
- **Strict Idempotency:** Any execution of a playbook, manifest, recipe, or state must produce identical target node state regardless of starting configuration. Multiple consecutive runs must yield zero unintended state changes.
- **Module Primacy over Command Execution:** Native declarative modules (`ansible.builtin.copy`, `puppet package`, `chef_gem`) must always be generated instead of arbitrary shell commands (`shell`, `command`, `raw`, `exec`).
- **Dynamic Inventory Integration:** Static IP inventories are banned. Automations must query dynamic cloud inventory plugins (AWS EC2, Azure Resource Manager, VMware vSphere).

## 3. Secret Management in Automation
- Plaintext secrets within automation variables, parameter files, or inventory groups are strictly forbidden.
- Secrets must be fetched dynamically at runtime via HashiCorp Vault API lookups, AWS SSM Parameter Store, or encrypted via Ansible Vault using enterprise-managed KMS keys.

## 4. Platform-Specific Implementation Rules

### 4.1 Ansible
- Always use Fully Qualified Collection Names (FQCN) (e.g., `ansible.builtin.template`, `community.crypto.openssl_certificate`).
- Tasks must specify explicit operational names, privilege escalation controls (`become: true`), and state bounds (`state: present`, `state: directory`).
- File creation must explicitly enforce owner, group, and octal permission modes (`mode: '0640'`).

### 4.2 Puppet, Chef, SaltStack
- Puppet: Enforce semantic resource ordering via chaining arrows (`->` and `~>`); avoid unconstrained resource declarations.
- Chef: Resources must explicitly handle notifications and subscriptions rather than triggering inline reboots.
- SaltStack: States must consistently use `require` and `watch` requisites to enforce deterministic state flow.

## 5. Example Production-Ready Ansible Task Block
```yaml
- name: Configure Secure SSH Daemon
  hosts: all
  become: true
  gather_facts: true
  vars:
    sshd_port: 22
    ssh_permit_root_login: "no"

  tasks:
    - name: Deploy Hardened sshd_config from Template
      ansible.builtin.template:
        src: sshd_config.j2
        dest: /etc/ssh/sshd_config
        owner: root
        group: root
        mode: '0600'
        validate: '/usr/sbin/sshd -t -f %s'
      notify: Restart OpenSSH Service

  handlers:
    - name: Restart OpenSSH Service
      ansible.builtin.systemd:
        name: sshd
        state: restarted
```
