# Circuit Response Lab

Explore how resistance, capacitance, and inductance shape a signal in an ideal series circuit. The schematic highlights the component whose voltage is plotted as the output. Start with an RLC circuit across the resistor for a visible resonance peak. [Play Now!](https://surfingcoder.com/apps/circuit-response-lab/)

![Series RLC circuit with gain and phase plots and adjustable components](docs/demo.webp)

## Explore

- **AC sweep** shows voltage gain and phase across frequency. **Tune to resonance** sets the source to the series-current resonance. RC and RL circuits offer **Tune to corner** instead. Turn on the RLC half-power markers to see the frequencies where resistive power is half its resonant maximum and the bandwidth between them.
- **AC waveform** shows three cycles of source voltage, output voltage, and loop current at the selected frequency. The source slider sets its peak voltage.
- **DC step** switches the source from zero to the specified voltage at time zero. Explore capacitor charging, inductor current rise, and underdamped, critically damped, or overdamped RLC response.
- Hover, tap, or use the arrow keys on either plot to inspect values at that frequency or time. The resistance, inductance, capacitance, and frequency sliders use logarithmic scales.

The model assumes ideal components, an ideal source, and zero initial energy in DC step mode. In a series RLC circuit, the resonance marker identifies the frequency where loop current peaks. The voltage across the capacitor or inductor can peak at a different frequency or have no distinct peak. The high-Q step view shows the first several oscillations. [AC series circuits](https://openstax.org/books/university-physics-volume-2/pages/15-3-rlc-series-circuits-with-ac) · [AC resonance](https://openstax.org/books/university-physics-volume-2/pages/15-5-resonance-in-an-ac-circuit) · [RLC transients](https://openstax.org/books/university-physics-volume-2/pages/14-6-rlc-series-circuits)

## Run locally

Serve this folder over HTTP and open it in a current browser. The app uses JavaScript modules and Canvas with no package dependencies.

```sh
python -m http.server 8080
```

Open [localhost:8080](http://localhost:8080/).

## Verify

```sh
node --check app.mjs
node --check plots.mjs
node --test model.test.mjs
```

## Circuit experiments

Vary resistance at fixed capacitance and inductance to compare bandwidth and resonance.

Use **Save reading** below the workspace to record up to six results per tab. Name each run, filter unchanged rows or move the last column to the front as a new baseline. Deltas use rounded display values with matching units. Download the full table as an offline HTML report before leaving the page. The report contains your saved text and numbers, so check the contents before sharing. Reloading clears the in-memory notebook.

![Comparison of two readings](docs/notebook.webp)
