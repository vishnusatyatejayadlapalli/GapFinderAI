export const SAMPLE_TITLE = "Operating systems: virtual memory";

export const SAMPLE_NOTES = `## Why virtual memory exists

A process should not have to know which physical RAM frames are free, and it should not be able to read another process's memory just by guessing an address. Virtual memory gives every process its own address space. The CPU translates a virtual address into a physical address before the memory access completes. The operating system decides which virtual pages currently occupy physical frames and which live on disk.

The usual page size in the systems we study is 4 KB. A virtual address is split into a virtual page number and an offset inside that page. The offset is not translated. Only the page number is looked up.

## Page tables and the TLB

The page table is the map from virtual page number to physical frame. A valid bit says whether that page is currently resident in RAM. A dirty bit says the page was written and must be copied back to disk before the frame is reused. A reference bit says the page was touched recently and is useful to replacement policies.

Looking up the page table in memory on every instruction would be far too slow. The translation lookaside buffer (TLB) is a small cache of recent page-table entries, usually inside the memory-management unit. On a TLB hit, translation finishes without walking the page table. On a TLB miss, the hardware or the OS walks the page table and then fills a TLB entry. A context switch to a different address space must not keep another process's translations, so the TLB is flushed or entries are tagged with an address-space id.

## Page faults

A page fault happens when a process references a virtual page whose valid bit is clear, meaning the page is not resident in physical memory. The faulting instruction is restarted after the operating system brings the page in. Handling the fault means choosing a frame, reading the page from disk if it already exists, updating the page table and the TLB, and resuming the process.

Not every fault means the process made an error. A demand-paged process starts with an empty resident set and faults pages in as it touches them. That first wave of faults is normal. An invalid access, such as dereferencing a null pointer or jumping into an unmapped region, is also reported through the fault path, and the operating system then kills the process or delivers a signal. The student trap is to treat every page fault as a bug. Demand paging faults are part of how the system is supposed to work.

## Replacement and Belady's anomaly

When RAM is full, the OS must evict a page before it can satisfy a new fault. FIFO evicts the page that was loaded earliest. Least recently used (LRU) evicts the page whose last reference is oldest. LRU usually keeps the working set, but exact LRU is expensive, so many kernels approximate it with a clock (second-chance) algorithm that scans reference bits in a circle.

FIFO is simple and can behave badly. Belady's anomaly is the result that, for FIFO, increasing the number of frames can increase the number of faults on some reference strings. LRU does not suffer Belady's anomaly. Stack algorithms, including LRU, have the inclusion property: the pages resident with N frames are a subset of the pages resident with N+1 frames. FIFO is not a stack algorithm.

The dirty bit matters at eviction time. A clean page can be dropped because disk already has the same bytes. A dirty page must be written out first. Skipping that write loses updates.

## Working set and thrashing

The working set of a process is the set of pages it has referenced in a recent window. As long as the resident frames cover the working set, the fault rate stays low. If the multiprogramming level is too high, no process gets enough frames for its working set. The CPU then spends most of its time servicing faults instead of running user instructions. That collapse is thrashing.

Adding more processes to a thrashing system makes it worse, because each process gets fewer frames. The repair is to lower the degree of multiprogramming, swap out an entire process, or otherwise give the remaining processes enough frames to hold their working sets. Buying a faster CPU does not fix thrashing if the bottleneck is disk service of page faults.

## Fragmentation and the effective cost of translation

Paging avoids external fragmentation because every frame is the same size and any free frame can hold any page. It still has internal fragmentation: the last page of a process is on average about half empty. Segmentation can match region sizes more closely but brings back external fragmentation. Paged segmentation uses pages inside segments so sharing and protection can follow segment boundaries while physical memory stays simple.

A rough effective access time with a TLB is: hit ratio times TLB translation cost, plus miss ratio times the cost of a page-table walk. This average assumes the page is resident. A page fault is orders of magnitude more expensive than a memory reference, because it waits on disk. That is why a high hit rate in the TLB and a low fault rate dominate real performance, and why a design that only optimizes the CPU pipeline will still feel slow if the working set does not fit.
`;
