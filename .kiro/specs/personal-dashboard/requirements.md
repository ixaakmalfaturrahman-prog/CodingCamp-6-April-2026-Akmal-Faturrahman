# Requirements Document

## Introduction

A personal dashboard web app built with HTML, CSS, and Vanilla JavaScript. The app runs entirely in the browser with no backend server. It provides a greeting with current time and date, a focus timer, a to-do list, and a quick links panel. All persistent data is stored using the browser's Local Storage API. The app is designed to be clean, minimal, and fast.

## Glossary

- **Dashboard**: The single-page web application that hosts all widgets.
- **Greeting_Widget**: The component that displays the current time, date, and a time-based greeting message.
- **Focus_Timer**: The countdown timer component set to 25 minutes by default.
- **Todo_List**: The component that manages a list of user tasks.
- **Task**: A single to-do item with a text label and a completion state.
- **Quick_Links**: The component that displays user-defined shortcut buttons to external URLs.
- **Link**: A single quick-link entry consisting of a label and a URL.
- **Local_Storage**: The browser's built-in `localStorage` API used for client-side data persistence.
- **Modern_Browser**: Chrome, Firefox, Edge, or Safari in their current stable versions.

---

## Requirements

### Requirement 1: Greeting Widget

**User Story:** As a user, I want to see the current time, date, and a contextual greeting, so that I have an at-a-glance overview when I open the dashboard.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time in HH:MM format, updated every minute.
2. THE Greeting_Widget SHALL display the current date in a human-readable format (e.g., Monday, April 6 2026).
3. WHEN the current hour is between 05:00 and 11:59, THE Greeting_Widget SHALL display the message "Good Morning".
4. WHEN the current hour is between 12:00 and 17:59, THE Greeting_Widget SHALL display the message "Good Afternoon".
5. WHEN the current hour is between 18:00 and 21:59, THE Greeting_Widget SHALL display the message "Good Evening".
6. WHEN the current hour is between 22:00 and 04:59, THE Greeting_Widget SHALL display the message "Good Night".

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a 25-minute countdown timer with start, stop, and reset controls, so that I can manage focused work sessions.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialize with a countdown value of 25 minutes (25:00).
2. WHEN the user activates the start control, THE Focus_Timer SHALL begin counting down in one-second intervals.
3. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL update the displayed time every second.
4. WHEN the user activates the stop control, THE Focus_Timer SHALL pause the countdown and retain the current remaining time.
5. WHEN the user activates the reset control, THE Focus_Timer SHALL stop the countdown and restore the displayed time to 25:00.
6. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop automatically and display a visual indicator to notify the user that the session has ended.
7. THE Focus_Timer SHALL display the remaining time in MM:SS format at all times.

---

### Requirement 3: To-Do List

**User Story:** As a user, I want to add, edit, complete, and delete tasks, so that I can track what I need to do throughout the day.

#### Acceptance Criteria

1. WHEN the user submits a non-empty task label, THE Todo_List SHALL add a new Task to the list and display it immediately.
2. IF the user submits an empty task label, THEN THE Todo_List SHALL reject the submission and display no new Task.
3. WHEN the user activates the complete control on a Task, THE Todo_List SHALL toggle the Task's completion state and apply a visual distinction to completed Tasks.
4. WHEN the user activates the edit control on a Task, THE Todo_List SHALL allow the user to modify the Task's text label inline.
5. WHEN the user confirms an edit with a non-empty label, THE Todo_List SHALL update the Task's text and exit edit mode.
6. IF the user confirms an edit with an empty label, THEN THE Todo_List SHALL reject the change and restore the original Task text.
7. WHEN the user activates the delete control on a Task, THE Todo_List SHALL remove the Task from the list permanently.
8. WHEN any Task is added, updated, completed, or deleted, THE Todo_List SHALL persist the full task list to Local_Storage.
9. WHEN the Dashboard loads, THE Todo_List SHALL read the task list from Local_Storage and render all previously saved Tasks.

---

### Requirement 4: Quick Links

**User Story:** As a user, I want to save and access shortcut buttons to my favorite websites, so that I can navigate to them quickly from the dashboard.

#### Acceptance Criteria

1. WHEN the user submits a valid label and URL, THE Quick_Links SHALL add a new Link and display it as a clickable button.
2. IF the user submits a missing label or missing URL, THEN THE Quick_Links SHALL reject the submission and display no new Link.
3. WHEN the user activates a Link button, THE Quick_Links SHALL open the associated URL in a new browser tab.
4. WHEN the user activates the delete control on a Link, THE Quick_Links SHALL remove the Link from the panel permanently.
5. WHEN any Link is added or deleted, THE Quick_Links SHALL persist the full link list to Local_Storage.
6. WHEN the Dashboard loads, THE Quick_Links SHALL read the link list from Local_Storage and render all previously saved Links.

---

### Requirement 5: Data Persistence

**User Story:** As a user, I want my tasks and quick links to be saved automatically, so that my data is not lost when I close or refresh the browser.

#### Acceptance Criteria

1. THE Dashboard SHALL use the browser Local_Storage API as the sole persistence mechanism for all user data.
2. WHEN Local_Storage data is read on load, THE Dashboard SHALL parse the stored JSON and restore the application state without requiring user action.
3. IF Local_Storage is empty or contains no recognizable data, THEN THE Dashboard SHALL initialize with an empty task list and an empty link list.

---

### Requirement 6: Layout and Visual Design

**User Story:** As a user, I want a clean, readable, and responsive layout, so that the dashboard is easy to use across different screen sizes.

#### Acceptance Criteria

1. THE Dashboard SHALL render all widgets in a single HTML file with one linked CSS file and one linked JavaScript file.
2. THE Dashboard SHALL apply a clear visual hierarchy so that each widget is visually distinct and easy to identify.
3. THE Dashboard SHALL use readable typography with sufficient contrast between text and background.
4. THE Dashboard SHALL be functional and visually consistent in Modern_Browser environments.
5. WHILE the viewport width is 768px or below, THE Dashboard SHALL reflow the layout to a single-column arrangement to remain usable on smaller screens.

---

### Requirement 7: Todo Time Columns

**User Story:** As a user, I want to assign a time to each task and see my tasks grouped into Morning, Afternoon, and Evening/Night columns, so that I can plan my day at a glance.

#### Acceptance Criteria

1. WHEN the user adds a new Task, THE Todo_List SHALL provide an optional time picker input so the user can set a specific time (HH:MM) for the Task.
2. THE Task_Model SHALL store an optional `time` field in HH:MM format alongside the existing `id`, `text`, and `done` fields.
3. WHEN a Task has a `time` value between 03:00 and 12:00 (inclusive), THE Todo_List SHALL display the Task in the Morning column.
4. WHEN a Task has a `time` value between 12:01 and 18:00 (inclusive), THE Todo_List SHALL display the Task in the Afternoon column.
5. WHEN a Task has a `time` value between 18:01 and 02:59 (inclusive, wrapping past midnight), THE Todo_List SHALL display the Task in the Evening/Night column.
6. WHEN a Task has no `time` value set, THE Todo_List SHALL display the Task in a separate Unscheduled section outside the three time columns.
7. THE Todo_List SHALL render the three time columns with the labels "Morning", "Afternoon", and "Evening/Night" as visible column headers.
8. WHEN the user edits a Task, THE Todo_List SHALL allow the user to update or clear the Task's `time` value.
9. WHEN any Task's `time` value is added, updated, or cleared, THE Todo_List SHALL re-evaluate the Task's column placement and re-render accordingly.
10. WHEN any Task is added, updated, or deleted, THE Todo_List SHALL persist the updated task list including the `time` field to Local_Storage.
11. WHEN the Dashboard loads, THE Todo_List SHALL read the task list from Local_Storage and render each Task in the correct column based on its stored `time` value.
12. IF a stored Task has no `time` field (legacy data from before this feature), THEN THE Todo_List SHALL treat the Task as having no time set and display it in the Unscheduled section.
13. WHILE the viewport width is 768px or below, THE Todo_List SHALL reflow the three columns into a single-column stacked layout.
