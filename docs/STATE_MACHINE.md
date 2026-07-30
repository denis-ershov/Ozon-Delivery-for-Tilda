# State Machine

Жизненный цикл доставки в виджете.

Полная диаграмма и правила инвалидации checkout — [PROJECT_PLAN.md](./PROJECT_PLAN.md#state-machine--жизненный-цикл-доставки).

## Состояния

`Idle` → `NeedRecalculate` → `Calculating` → `Ready` → `PvzSelecting` → `PvzSelected` → `OrderReady` → `Submitting`

Ветки: `Error`, `Offline`.
