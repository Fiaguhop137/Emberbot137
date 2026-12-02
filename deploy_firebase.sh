#!/bin/bash
git sync
cd /home/firebot/git/xkcf
firebase deploy --only hosting:xkcf-1f89a

cd /home/firebot/git/random_bs
firebase deploy --only hosting

cd /home/firebot/git/PoisonFrog
firebase deploy --only hosting,firestore:rules
