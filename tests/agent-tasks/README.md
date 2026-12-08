# Agent task tests

Written requests for testing whether a fresh agent, following AGENTS.md and the skills, gets the result right. Give an agent the brief, in a fresh clone, then check its project:

```bash
python3 tools/check.py <project-folder> --expect tests/agent-tasks/<task>.json
```

The check must pass with no errors and no failed expectations. Then look at it: the validator can't judge whether the panel reads well or the screen makes sense.

| Task | Brief |
|---|---|
| [01-start-bike-hire](01-start-bike-hire.json) | Run the start skill. Answers: 1) a bike-hire app, phone only; 2) commuters, and tourists; 3) at a street dock, often in the rain, sometimes at night; 4) find a bike, unlock it, end the ride; 5) none. |
| [02-tablet-in-rain](02-tablet-in-rain.json) | In the example, add a scenario where the shop assistant checks stock on a tablet in the loading bay, starting in rain. |
| [03-variant](03-variant.json) | In the example, add a second design for 'Find the pickup point' that shows only the code, big, with the map one tap away. |
| [04-defaults](04-defaults.json) | In the example, make 'Order the shoes' open with a slow device and large text on, and say why in the panel. |
| [05-condition](05-condition.json) | Add a 'Fogged screen' condition to the example only (not the template), in the Surroundings group, and turn it on for 'Ride there'. |
| [06-import-prototype](06-import-prototype.json) | Here's my prototype (an HTML page of a parking-payment screen). Put it in a new UXShoes project: one scenario, a driver on a phone at a dark car park with gloves on, in landscape. |

For task 06, give the agent a small HTML page as the prototype: a parking payment screen showing a total of £4.60 (the check looks for that text in the imported variant, so a placeholder can't pass).
