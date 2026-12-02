#!/bin/bash
set -e
cd /home/firebot/git/Emberbot137
python3 encrypt.py
zip discord.zip discord.js style.css discord.html Emberbot137.css dragondog558.css
git sync
