# Four study plates

Open an STL in the repository’s 3D viewer or a local mesh viewer. If asked for a unit, choose **millimetres**. A low side view shows the internal fall. A top view shows the bore pattern. [Annotated drawing](../figures/plates.svg)

| File | Size in plan | Rows × columns | Rise | Axial spread | End diameter |
| --- | --- | ---: | ---: | ---: | ---: |
| [hand.stl](hand.stl) | 92 × 60 | 12 × 5 | 0 | 90% | 1.2500 |
| [hand-178.stl](hand-178.stl) | 92 × 60 | 12 × 5 | 15 | 96% | 1.1250 |
| [rain.stl](rain.stl) | 210 × 154 | 20 × 9 | 0 | 90% | 1.0500 |
| [rain-176.stl](rain-176.stl) | 210 × 154 | 20 × 9 | 15 | 90% | 1.2075 |

STL carries no units or material properties. The common thickness of 2 mm is measured parallel to the body z-axis. The high side is at positive x. Within each family a row contains equal 24-sided bores and the per-row pitch along y is constant. Their inscribed polygon approximation slightly reduces the absolute circular area in the numerical model by the same relative factor in all files. Interior rows compensate changes in the two end rows.

[tools/plates.js](../tools/plates.js) writes binary triangles. [audit/review.py](../audit/review.py) checks orientation, paired edges, Euler characteristic and signed volume. Rebuild with `node tools/plates.js`.

**Dry inspection only.** Each mesh is a lower plate. The enclosing ceiling, air path, shutoff mechanism, seals, hose connection and housing are absent. The meshes cannot contain a water charge and have no pressure rating. Do not install them or change any plumbing. See the [bench test](../docs/PROTOCOL.md#optional-study-for-a-design-lab) for the additional measurements an independent experiment needs.
