# Evidence, assumptions and reuse

[Home](../README.md) · [Methods](METHODS.md) · [Data](DATA.md)

The showerhead results are computations from the supplied code. The sources below support individual mechanisms, typical adjustments or checks on the approximations. None supplies the simulated household distribution, ranks these designs or measures the probabilities printed by a model. Counts in the study refer to synthetic cases.

## What manufacturers say

- [Hansgrohe, Showers FAQ, dripping after use](https://www.hansgrohe.com/service/faq/showers) describes delayed drainage and surface tension. Its advice to tilt is conditional on an overhead unit with a suitable ball joint.
- [Mira, Why my deluge shower head keeps dripping after use](https://www.mirashowers.co.uk/support/help-and-faq/why-my-deluge-shower-head-keeps-dripping-after-use) describes intermittent drain down and the roles of installation and retained pipework water. We exclude the pipework, temperature and weather dependence.
- [TOTO, シャワーを止めてもポタポタ水が落ちる](https://jp.toto.com/support/repair/bath/showerdrip/) distinguishes intermittent release from continuing leakage and discusses small openings, air and retained water. Use guidance specific to your fitting when service is needed.
- [GROHE Grandera 210, 2024 catalogue, p. 75](https://cdn.cloud.grohe.com/Literature/Brochures/G/GRO/GROHE_Pricelist-2024_en_CEE/original/GROHE_Pricelist-2024_en_CEE.pdf#page=75) lists a ±15° ball joint on one model. [Hansgrohe Unica Croma 26506000](https://pro.hansgrohe.com/articledetail-unica-shower-bar-croma-90-cm-26506000) describes a 45° slide adjustment. Joint travel and the absolute angle of a spray face are different measurements. These examples motivate checking the accessible range of each fitting. They cannot justify forcing a specific angle.

## Capillarity and small holes

1. Rod Cross (2016), [Filling or draining a water bottle with two holes](https://doi.org/10.1088/0031-9120/51/4/045014), *Physics Education* 51, 045014, [section 2.2, printed pp. 3–4](https://iopscience.iop.org/article/10.1088/0031-9120/51/4/045014/pdf#page=4). Flow stopped with roughly 10 mm of head above a 2 mm side opening. The section also distinguishes jet cessation from continued dribbling. We compare the stopping height with a 4σ/d pressure scale and include a [stronger pinning test](../data/bottle.json). The contact line and orientation of a shower tip may differ considerably.
2. C. Schwefler, P. Nienaber and H. C. Mayer (2023), [The Emptying of a Perforated Bottle](https://www.mdpi.com/2311-5521/8/8/225), *Fluids* 8, 225, Fig. 2. Their illustrated open, closed-top and small-perforation conditions took roughly 1, 8 and 13 s respectively. A small new air path can change the discharge regime, even increasing the time required. Our steady flow calculations do not reproduce the transition to glugging, and we do not transfer their times.
3. C. Clanet and J. C. Lasheras (1999), [Transition from dripping to jetting](https://web.eng.ucsd.edu/mae/groups/lasheras/papers/DrippingtoJetting.pdf#page=2), *J. Fluid Mech.* 383, 307–326. The discussion of slow dripping and corrections to Tate’s balance motivates the packet scale for [tip storage](../study/drops.js). Neither packet scale in this study was fitted to a shower nozzle.
4. IAPWS (2014), [Revised Release on Surface Tension of Ordinary Water Substance](https://iapws.org/public/documents/CH-L9/Surf-H2O-2014.pdf#page=4), Table 1. This supplies context for an ordinary-water scale near 0.072 N/m. Our temperature-independent ranges, effective coefficients and low stress values are sensitivity assumptions. No temperature is inferred from them.

## Design precedents and missing performance tests

[JP5930510B2](https://patents.google.com/patent/JP5930510B2/en) describes exposing a showerhead passage to atmospheric pressure after shutoff. [EP4578555A1](https://data.epo.org/publication-server/rest/v1.2/patents/EP4578555NWA1/document.pdf#page=2) describes elastic outlet seals. Prompt discharge and holding back discharge are different design objectives. These documents are examples of proposed mechanisms. They provide no independent efficacy test for these numerical chambers. We model a pressure boundary and provide no valve or seal geometry.

The National Bureau of Standards report [Development and Evaluation of a Test Method for Shower Heads](https://nvlpubs.nist.gov/nistpubs/Legacy/IR/nbsir82-2630.pdf), NBSIR 82-2630, describes measurements of spray distribution and flow under pressure. Our area and second-moment constraints are deliberately much simpler. The study establishes no hydraulic equivalence under supply pressure.

## Which numbers did we choose?

The [protocol](../study/protocol.json) specifies the entire sampling scheme. The two rectangular gallery sizes, row and nozzle counts, the initial charge, viscosity, discharge and entry coefficients, casting deviations, typical angles, error ranges, imposed air challenge, time bins, measurement thresholds and objective are constructed inputs. Dimensions are not copied from named products. The finite-air path sizes, gas coefficients and the illustrative collection-error bound are additional assumptions. The [fictional CSV](../examples/synthetic.csv) is a hand-authored software fixture. There is no participant data in this release.

## Assets and licenses

- [Poseidon’s Kiss](https://github.com/noclipepe/poseidons-kiss) inspired the split into an everyday technique and a design study. No assets or measured data were imported from it.
- The field reader, publication utilities and PDF form implementation continue [Cold Water Sandwich](https://github.com/AlexYeh-Z/cold-water-sandwich) and [Poseidon’s Revenge](https://github.com/AlexYeh-Z/poseidons-revenge). The [MIT license](../LICENSE) retains the notices for adapted code.
- [Source Serif 4](https://github.com/adobe-fonts/source-serif) is the embedded heading font, reused from the previous reader with the [SIL Open Font License](../site/OFL.txt). The standalone HTML contains the notices and font license. Other text uses platform fonts.
- [tools/figures.js](../tools/figures.js) generates the SVG diagrams. [tools/movies.js](../tools/movies.js) renders all four movies from the raw simulated traces with [site/draw.js](../site/draw.js), which also draws the offline reader. The WebPs carry source information in XMP. They are original schematics with illustrative falling water. No photographic footage or measured drop sequence is represented.
- [tools/plates.js](../tools/plates.js) produces the four binary STL patterns. External publications and products linked here remain with their respective authors and owners.
