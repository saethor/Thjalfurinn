# A Parent's unlock is a stored setting, and only it can be lowered

A **Parent** can open **Difficulties** for one of their **Players** by hand. Per **Player** they keep one setting, "opened up to": nothing, Miðstig or Framhald. Opening Framhald opens Miðstig with it, so **Difficulties** stay in order. Each change is stored with when it was made. The **Player's** open **Difficulties** are the higher of that setting and what training has earned ([ADR 0018](./0018-difficulties-unlock-by-days-trained-and-are-derived.md)). The setting doesn't touch the count of **Days** trained: a **Player** opened to Miðstig on their first **Day** still earns Framhald at 10 **Days**.

A **Parent** can lower their setting to undo a mis-tap or a "too soon". They can't lock a **Difficulty** that training earned: taking back what a child earned is pressure, and **Parents** stay in charge of the shortcut, not of the progress. If training has since caught up, lowering the setting changes nothing the **Player** sees. Only the **Player's** **Parent** can change it: not a **Coach**, not the **Player**.

## Considered Options

- **Derive it like training unlocks**: impossible. A **Parent's** choice isn't in the recorded runs, so it has to be stored.
- **Unlocks are permanent, hand ones included**: rejected. A **Parent** who opened Framhald too soon would have no way back.
- **A Parent can lock any Difficulty, overriding training**: rejected. It turns earned progress into something that can be taken away, against "motivating, not pressuring".
- **One stored unlock per Difficulty**: rejected. It allows Framhald open with Miðstig locked, and every lock check would have to handle the gap. One "opened up to" value can't express it.
