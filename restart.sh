#!/bin/bash
set -e
cd /home/firebot/git/Emberbot137
python3 encrypt.py
git sync
