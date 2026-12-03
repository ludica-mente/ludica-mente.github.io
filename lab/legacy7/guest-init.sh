#!/bin/bash
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
exec >/dev/ttyS0 2>&1
mount -t proc proc /proc || true
mount -t sysfs sysfs /sys || true
mount -t devtmpfs devtmpfs /dev || true
mkdir -p /dev/pts /dev/shm /evidence /tmp
mount -t devpts devpts /dev/pts || true
mount -t tmpfs tmpfs /dev/shm
chmod 1777 /dev/shm /tmp
mount /dev/vdb /evidence || { echo EVIDENCE_MOUNT_FAILED; poweroff -f; }
ip link set lo up
chown 10001:10001 /evidence
uname -a > /evidence/kernel.txt
cat /etc/os-release > /evidence/os-release.txt
dpkg-query -W > /evidence/packages.txt
ls /sys/class/net > /evidence/interfaces.txt
runuser -u ludi -- env -i HOME=/home/ludi PATH=/usr/bin:/bin LANG=C.UTF-8 xvfb-run -a -s "-screen 0 1280x900x24" bash -c 'openbox >/evidence/window-manager.log 2>&1 & WM=$!; sleep 2; python3 /inputs/catalog.py; RC=$?; kill "$WM" 2>/dev/null || true; exit "$RC"' > /evidence/browser-test.log 2>&1
echo $? > /evidence/browser-test-exit.txt
cat /proc/meminfo > /evidence/final-meminfo.txt
cat /proc/swaps > /evidence/swap.txt
dmesg > /evidence/dmesg.txt
grep -Ei 'out of memory|oom-kill|killed process|invoked oom-killer' /evidence/dmesg.txt > /evidence/oom.txt || true
sync
umount /evidence
poweroff -f
