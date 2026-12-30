#!/bin/sh
case "$1" in
  Username*) echo "x-access-token" ;;
  *) echo "$VAULT_TOKEN" ;;
esac
