#!/bin/sh
# Create the virtual CAN bus vcan0 (Linux; on the Pi it already exists via systemd-networkd).
set -e
sudo modprobe vcan
ip link show vcan0 >/dev/null 2>&1 || sudo ip link add dev vcan0 type vcan
sudo ip link set vcan0 up
echo "vcan0 up. Try: candump vcan0"
