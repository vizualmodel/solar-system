# Solar Observatory

Explore planets, moons and satellites through independent views that share one clock. Discover contains ready-to-run investigations and your saved experiments. Each opens paused so you can inspect the scene before pressing Play.

## Find your way around

Drag a view to orbit and scroll to zoom. Split it horizontally or vertically to compare viewpoints. Click a view to make it active, then use Model UI → Camera to choose its focus and tracking. Display controls labels, orbits, body size and Moon orbital spacing independently for each view.

The timeline sets the UTC date, FROM/TO range and playback speed in simulated days per real second. Charts compares the physical separation of two selected bodies in AU and kilometres across that range. Its curve uses 100 samples; the sampled minimum is not necessarily the true closest approach. Use the closest-approach search to refine an event within the selected interval.

## Where the positions come from

The normal observatory uses bundled JPL Horizons orbital elements from 1 January 1990 through 1 January 2031. It propagates Keplerian orbits from adjacent source epochs and blends their positions smoothly. Moons are positioned relative to their parent bodies. The scene uses J2000 ecliptic axes; the display rotates those axes for the 3D view.

This is an approximate geometric model, not an interacting N-body integration. Changing the display does not change gravity. Light travel time and apparent-position corrections are not solved. UTC is converted to an approximate terrestrial time using a fixed leap-second offset. Use it to explore geometry and motion; do not treat it as a precision ephemeris or navigation system.

## Size, distance and eclipses

Bodies are often enlarged to make the planets visible together. Moon spacing can also be exaggerated. Charts always uses physical positions, independent of display magnification. For eclipse geometry and satellite close-ups, the included recipes use true body size and true Moon orbital distances.

The northern Spain experiment compares an off-axis Earth–Moon–Sun alignment with an observer near Oviedo. Its start time is first external contact in this bundled model, not a published contact prediction. Earth rotation, observer location, viewing direction and zoom affect what you see. Atmospheric glow and local scenery help illustrate the view; they do not establish precision contact times or local visibility forecasts.

## Satellites and historical missions

ISS and Hubble use bundled orbital snapshots. Near each snapshot epoch, SGP4 provides orbital motion; outside the snapshot’s ±3-day window, a two-body continuation is illustrative. Spacecraft attitude and assembly history are illustrative at every date. The ISS recipe starts at its bundled epoch, with a true-size station and an approximately 300-metre tracking camera at real-time speed.

Apollo 11 uses a separate July 1969 Earth–Moon context from hourly JPL vectors. Sixteen authored chapters combine historical event times, original captions and illustrative spacecraft paths, attitudes, staging and terrain. Dashboard values are estimates from that reconstruction. Optional archival audio plays at its original speech speed. Stop mission restores your previous observatory setup, paused.

## Keep an investigation

Save current setup as experiment captures the actual UTC date, range, speed, views, camera poses, layout, active view and chart pair. Mission saves include their chapter, presentation position and return session. Personal experiments stay in this browser and rerun without an agent; export a personal experiment from its page to keep a separate copy. A saved setup is not a recorded scientific result.

Session controls also save or export the whole simulation state. The Agent pane remains available for open-ended investigations. The built-in Guide experiments run locally without a Bridge conversation.
