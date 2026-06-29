"""Wallet Engine — double-entry ledger.

Domain rules
============
* Every state-changing operation produces a **balanced ledger entry**
  whose debit total equals its credit total.
* Wallets ("accounts" in accounting parlance) carry an immutable
  ``account_type`` (asset / liability / revenue / expense) so balance
  sign conventions are explicit.
* Player-facing balances ("main", "bonus", "reward") are *views* over
  the underlying ledger – never mutated directly.
* Every entry has a ``transaction_id`` (state machine) so failures roll
  back atomically and audit trails are append-only.
"""
from __future__ import annotations
