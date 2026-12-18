---
modified: 2026-07-30 13:06
author: Jorge
date: 2026-07-30 13:05
---
## Why Arch

- **Rolling release** — always get the latest kernel, compilers (GCC, Clang), Python, CUDA, ROCm. No waiting 6 months for a new Ubuntu release to get updated libraries.
- **AUR (Arch User Repository)** — VASP, Quantum ESPRESSO, SIESTA, netcdf, hdf5, openmpi, and tons of scientific packages are available without hunting down PPAs or building manually.
- **Minimal base** — no bloat. Install exactly what you need.
- **Up-to-date toolchain** — GCC, LLVM/Clang, Intel oneAPI are current. Important for scientific code that needs modern compiler features.
- **Wiki** — the Arch Wiki is the best Linux documentation on the internet. Every kernel parameter, driver issue, and CUDA setup is documented.
- **KISS philosophy** — you know exactly what's installed and why. Reproducible setups.

## The Downsides

- **Maintenance overhead** — you must read the news before `pacman -Syu`. Kernel/NVIDIA driver mismatches are the most common issue.
- **NVIDIA drivers are fragile** — kernel updates can break `nvidia` if you don't use `nvidia-dkms`. On Ubuntu, this is handled for you.
- **No vendor support** — VASP officially supports CentOS/RHEL and Ubuntu. If something breaks, you're on your own.
- **Not for beginners** — if you just want to do physics and not debug your OS, Ubuntu/Pop!_OS saves time.

## Alternatives

### Ubuntu / Pop!_OS

**Pros:**
- "It just works" — NVIDIA drivers, CUDA, and most scientific packages have official `.deb` support.
- LTS releases are stable for years. Good for a machine that must not break.
- Largest community — every issue has an Ubuntu-specific answer.
- VASP officially supports Ubuntu.

**Cons:**
- Old packages on LTS. Python might be 3.10 when you need 3.12 features.
- PPAs are messy — Ubuntu's equivalent of AUR is fragmented across launchpad PPAs.
- Snaps are forced on recent Ubuntu releases.

**Verdict:** Best if you want zero maintenance and don't need bleeding-edge software.

### Fedora

**Pros:**
- Semi-rolling — fresh packages, more tested than Arch.
- Good SELinux integration (security-conscious labs).
- Red Hat ecosystem — if your HPC cluster runs RHEL, Fedora is the upstream.
- Good Wayland + PipeWire defaults.

**Cons:**
- Smaller community than Ubuntu for scientific packages.
- RPM Fusion needed for NVIDIA drivers and non-free codecs.

**Verdict:** Good middle ground between Arch and Ubuntu. Modern but stable.

### NixOS

**Pros:**
- **Reproducible** — your entire system configuration is a single file. Perfect for sharing setups with collaborators.
- Rollbacks — if an update breaks something, just reboot into the previous generation.
- `nix-shell` — create per-project environments with exact dependencies. No more "it works on my machine."
- Great for HPC — you can reproduce the exact same environment on your laptop, desktop, and cluster.

**Cons:**
- **Steep learning curve** — Nix is a functional language. Everything is different.
- NVIDIA/CUDA setup is harder than on Arch or Ubuntu.
- Documentation is improving but still sparse.

**Verdict:** The future of scientific computing environments, but not yet easy enough for daily driver use unless you're willing to invest time.

### Debian Stable

**Pros:**
- Rock-solid stable. Will not break for years.
- Huge package repository.
- Official base for many HPC cluster images.

**Cons:**
- Ancient packages. Python, CUDA, compilers will be 1-3 years old.
- Not suitable for a workstation where you need recent ML libraries.

**Verdict:** Good for servers or HPC login nodes, bad for a developer workstation.

## OS Recommendation by Use Case

| Use case | Best OS |
|----------|---------|
| Daily driver + ML + physics, enjoy tinkering | **Arch Linux** |
| Zero maintenance, just works | **Ubuntu LTS** |
| Balance of fresh packages and stability | **Fedora** |
| Reproducible research, shared setups | **NixOS** |
| HPC cluster / server | **Debian Stable** or **RHEL/Rocky** |

## Arch-Specific Tips for Physics/ML

### CUDA Setup
```bash
# Install nvidia-dkms so kernel updates don't break drivers
pacman -S nvidia-dkms nvidia-utils cuda
```

### ROCm Setup
```bash
# For AMD GPUs
pacman -S rocm-hip-sdk rocm-opencl-sdk
# Consider using a container for ROCm to avoid mesa conflicts
```

### Scientific Stack
```bash
pacman -S python python-numpy python-scipy python-matplotlib \
          python-pandas python-jupyterlab python-pytorch \
          openmpi blas lapack fftw hdf5 netcdf
```

### DFT Software (AUR)
```bash
# Quantum ESPRESSO, SIESTA, and many others are in the AUR
yay -S quantum-espresso siesta cp2k
# VASP requires a license, build from source using AUR pkgbuild
```

### Containers (Recommended for Reproducibility)
- Use `docker` or `apptainer` (HPC-friendly) for complex stacks like ROCm, specific CUDA versions, or VASP builds.
- Keeps your base system clean and makes results reproducible.

