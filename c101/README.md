# 101: GitHub Copilot Fundamentals Training
## Introduction

Welcome to Copilot 101!  
This training is designed for beginners and is delivered live with slides, but you can also follow along using this file or a recording.  
You'll learn how to use GitHub Copilot, Copilot Chat, and Copilot Edits through hands-on exercises and demos.

## Table of Contents

- [Module 1 - Copilot Overview](#module-1--copilot-overview)
- [Module 2 - Copilot, Copilot Chat & Copilot Edits Interaction](#module-2--copilot-copilot-chat--copilot-edits-interaction)
- [Module 3 - RPS Demo: Building a Rock Paper Scissors (RPS) Game](#module-3--rps-demo-building-a-rock-paper-scissors-rps-game)
- [Module 4 - Prompt Engineering](#module-4--prompt-engineering)
- [Module 5 - Governance and Control](#module-5--governance-and-control)

---

## Module 1 - Copilot Overview

### Objective

This module introduces GitHub Copilot, its features, and limitations. By the end, you'll be able to:

1. **Understand GitHub Copilot:** Learn what Copilot is and how it helps developers.
2. **Get Started with Copilot:** Know the prerequisites and supported IDEs.
3. **Identify Use Cases:** See where Copilot works best (coding, unit testing) and where it's not suitable (like generating production data).
4. **Explore Copilot Chat:** Find out where Copilot Chat is in VS Code and what it's for.

### Copilot Overview

- **Documentation:** [GitHub Copilot Docs](https://docs.github.com/en/copilot)
- **Who Uses Copilot?**  
  Copilot helps many roles:
  - Software Engineers (Developers & QA)
  - DevOps Engineers
  - Application Security Engineers
  - DBAs
  - Data Scientists
  - Platform Engineers
  - Product Owners
  - Security Professionals
  - ...and more!

- **Key Features:**
  - Direct code writing
  - IDE integration via plugins

- **Not Recommended For:**
  - Generating production data

- **Copilot Chat:**  
  Use chat for:
  - Asking software development questions in natural language
  - Learning new coding techniques
  - Pair programming and collaboration

- **Workshop Use Cases:**  
  We'll focus on Python and cover:
  - Coding examples
  - Generating unit tests
  - Translating Python 2.x to 3.x

---

## Module 2 - Copilot, Copilot Chat & Copilot Edits Interaction

### Objective

Learn how to use Copilot, Copilot Chat, and Copilot Edits. By the end, you'll be able to:

1. Use inline suggestions and completions in your IDE.
2. Interact with Copilot Chat for explanations and error fixes.
3. Use Copilot Edits to make changes across files using natural language.

_Repo setup was covered as a prerequisite. See `SETUP.md` for details._

---

### Getting Started with Copilot

1. **Inline Suggestions:**  
   Start typing code. Copilot will show suggestions in gray ghost text. Press `Tab` to accept. you can also use `Cmd(or Ctrl)+Right Arrow` to accept the suggestion segment by segment.

2. **Completions Panel:**  
   Press the copilot icon drop down on the top right of the search bar from there open configure code completions panel. and there you can open the completions panel to see more suggestions.

3. **Fix Code:**  
   Try introducing a syntax error:
   ```python
   def print_hello():  
       print("Hello, World!" # ← incomplete parenthesis
   ```
   Right-click, select **Copilot > Fix This**, and Copilot will suggest a fix.

4. **Explain Code:**  
   Right-click, select **Copilot > Explain This** to get an explanation.

---

### Getting Started with Copilot Ask

1. **Say Hello:**  
   Type "Hello, Copilot!" in the chat window.

2. **Check Limits:**  
   Ask: "What can you help me with?" or "What are your limitations?"

3. **Test Knowledge:**  
   Ask: "Can you explain how to implement a binary search in Python?"

4. **Use Slash Commands:**  
   Type `/` in chat to see commands like `/explain`, `/fix`, `/clear`.

5. **Explore Chat Participants:**  
   Type `@` in chat to see available participants (e.g., `@workspace`, `@vscode`).  
   _Tip: Use participants to scope your questions!_

---

### Getting Started with Copilot Edits

1. **Start Editing:**  
   Press the Set Mode button on the bottom left of the Copilot Chat panel in ordder to switch to Copilot Edits mode. 

2. **Enter a Prompt:**  
   Example: "Add a default route for app101.py and app201.py."

3. **Review and Iterate:**  
   Copilot will edit your files. Review changes and refine with more prompts.

---
### Copilot Agent Mode

1. **Start Agent Mode:**  
   Press the Set Mode button on the bottom left of the Copilot Chat panel to switch to Copilot Agent mode. or use the shortcut `Cmd(or Ctrl)+Shift+I`.

   **enter a Prompt:**
   Example: Look through my project and create a new file called `ProjectSummary.md` that summarizes the project structure and purpose.

   **watch Copilot Agent in action:**
   Copilot will develop its own plan on how to complete the task and will iterate through the steps to complete it.

---

**Tip:**  
For more shortcuts, see [Copilot Environment Configuration](https://docs.github.com/en/copilot/configuring-github-copilot/configuring-github-copilot-in-your-environment).

---

## Module 3 - RPS Demo: Building a Rock Paper Scissors (RPS) Game

### Objective

Build a feature from scratch using Copilot's capabilities. By the end, you'll be able to:

1. Scaffold new code with inline suggestions.
2. Use Copilot Chat for logic generation.
3. Apply Copilot Edits to refactor code.
4. Generate unit tests and review code.

---

### Building the RPS Game Step-by-Step

#### Step 1: Create the Game File Structure

1. Create a new file called `rps_game.py` in the `c101` directory.
2. Add a comment at the top to give Copilot context:
   ```python
   #CLI Rock Paper Scissors Game
   ```
3. Start typing the import statements and let Copilot suggest the needed modules.

Example Copilot output:
```python
import random
import sys

def main():
    # Main game loop
    pass
```

---

#### Step 2: Generate Game Logic with Copilot Chat

1. Highlight the new function or its comment.
2. In Copilot Chat, prompt:
   > Write a function to play rock paper scissors using only built-in Python libraries. The function should take the player's choice, randomly select the computer's choice, and return who wins. Include input validation.
3. Copy the generated helper function into your `rps_game.py` file.
   example:
```python
   # ...existing code...

VALID_CHOICES = ["rock", "paper", "scissors"]

def play_rock_paper_scissors(player_choice):
   """Plays a round of Rock Paper Scissors.

   Args:
      player_choice (str): The player's choice ("rock", "paper", or "scissors").

   Returns:
      dict: A dictionary with player's choice, computer's choice, and the result ("win", "lose", or "tie").

   Raises:
      ValueError: If the player's choice is invalid.
   """
   normalized_choice = player_choice.lower()
   if normalized_choice not in VALID_CHOICES:
      raise ValueError(f"Invalid choice: {player_choice}. Choose from {', '.join(VALID_CHOICES)}.")

   computer_choice = random.choice(VALID_CHOICES)

   if normalized_choice == computer_choice:
      result = "tie"
   elif (
      (normalized_choice == "rock" and computer_choice == "scissors") or
      (normalized_choice == "paper" and computer_choice == "rock") or
      (normalized_choice == "scissors" and computer_choice == "paper")
   ):
      result = "win"
   else:
      result = "lose"

   return {
      "player": normalized_choice,
      "computer": computer_choice,
      "result": result
   }
   # ...existing code...
```
---


#### Step 3: Create Interactive Interface with Copilot Edits

1. Select the `play_rps` function in your file.
2. Open Copilot Edits mode.
3. Prompt:
   > Create an interactive command-line interface for the rock paper scissors game. Allow players to play multiple rounds, keep score, and quit when they want.
4. Review and accept the suggested changes.

---

#### Step 4: Generate Unit Tests

1. Create a new file `test_rps_game.py` in the `tests/` directory.
2. Highlight your main game logic function.
3. Right-click, choose **Copilot > Generate Tests**.
4. Copy the generated test code into `test_rps_game.py`.

Example test structure:
```python
import unittest
from c101.rps_game import play_rps

class TestRPSGame(unittest.TestCase):
    def test_valid_choices(self):
        # Test valid game outcomes
        pass
```

---

#### Step 5: Enhance User Experience with Inline Chat

1. Highlight the game output/result display code.
2. In inline chat (`Cmd+I` on Mac), prompt:
   > Add ASCII art to make the game more engaging. Show both player and computer choices visually.
3. Accept the suggestion to improve the user interface.

Example code:
```python
#CLI Rock Paper Scissors Game with ASCII Art
import random
import sys

ASCII_ART = {
    'rock': '''
    _______
---'   ____)
      (_____)
      (_____)
      (____)
---.__(___)
''',
    'paper': '''
     _______
---'    ____)____
           ______)
          _______)
         _______)
---.__________)
''',
    'scissors': '''
    _______
---'   ____)____
          ______)
       __________)
      (____)
---.__(___)
'''
```
---

#### Step 6: Add Game Statistics and Review

1. Select the entire game file.
2. In Copilot Chat, prompt:
   > Add functionality to track game statistics (wins, losses, ties) and display them at the end of each session.
3. After implementing, right-click and select **Copilot > Review and Comment** for code feedback.

---

#### Step 7: Test Your Game

Run your completed game with:
```bash
python c101/rps_game.py
```

Your game should now be fully functional using only Python's built-in libraries!

---

## Module 4 - Prompt Engineering

### Objective

Learn how to craft prompts for Copilot. By the end, you'll be able to:

1. Use zero-shot, one-shot, and few-shot prompt techniques.
2. Generate and refine code/tests with prompts.
3. Build and debug applications with Copilot.

---

### Prompt Engineering Techniques

The **RIC-EFC framework** emphasizes three key elements for effective prompts:
- **Role (R)**: Define the expertise or perspective Copilot should adopt
- **Intent (I)**: Clearly state what you want to accomplish
- **Context (C)**: Provide relevant background information

There are three key methods we can use for Prompt Engineering in Copilot:

- **Zero-Shot Prompting:** Asking Copilot to perform a task without giving it any examples. For instance, asking it to generate unit tests for an entire file.
- **One-Shot Prompting:** Providing a single example to guide Copilot's output. For example, asking for unit tests and providing one sample test case to set the pattern.
- **Few-Shot Prompting:** Similar to one-shot, but providing multiple examples to give Copilot more context and guidance.

---

### Hands-On Demo: Building a Calculator with Strategic Prompts

In this demonstration, we'll build a complete calculator application in `Calculator.py` using different prompt engineering techniques. Each step will highlight which technique is being used.

#### **Step 1: Project Setup with Role Prompting**

**Technique Used: Role Prompting**

1. Open the `calculator.py` file in the `c101` directory.
2. In Copilot Chat, enter this prompt:

   ```
   As an experienced Python developer help me create the foundation for a calculator program. I need a well-structured class-based approach with proper documentation.
   ```

   *This prompt establishes Copilot's role as an experienced Python developer*

3. Review the generated class structure and place it in your `Calculator.py` file.

#### **Step 2: Advanced Features with Context**

**Technique Used: Providing Context**

1. In Copilot Chat, use this contextual prompt:

   ```
   Given that this calculator will be used by students learning mathematics, add methods for power calculations, square root, and percentage calculations. The calculator should handle common student errors gracefully and provide helpful and descriptive error messages. Consider that students might input negative numbers for square roots or attempt complex calculations.
   ```
   
   *This prompt provides educational context that influences how Copilot designs the methods.*

2. Review and integrate the generated advanced methods.

#### **Step 3: User Interface with Combined Techniques**

**Technique Used: Role + Intent + Context**

1. At the bottom of your Calculator class, prepare to add a main interface.
2. Use this comprehensive prompt:

   ```
   As a user experience designer for educational software, I need to create a command-line interface for this calculator. The intent is to build an interactive menu system that allows students to select operations, input numbers, and see results clearly.This will be used in a classroom setting where students need clear instructions and error handling. Include a help menu and the ability to perform multiple calculations in sequence.
   ```

   *This prompt combines all three techniques: role (UX designer), clear intent (interactive menu), and context (classroom setting).*

3. Implement the generated interface code.

#### **Step 4: Testing with Role Prompting**

**Technique Used: Role Prompting**

1. Create a new section in your file for testing.
2. In Copilot Chat, enter:

   ```
   As a quality assurance engineer focused on educational software testing, generate comprehensive test cases for this calculator. Include edge cases, error conditions, and typical student usage patterns.
   ```

   *This establishes Copilot's role as a QA engineer with educational focus.*

3. Add the generated test cases to your file.

#### **Step 5: Documentation with Context**

**Technique Used: Providing Context**

1. Select your entire Calculator class.
2. Use this contextual prompt:

   ```
   This calculator will be used in a high school mathematics classroom where students are learning basic arithmetic operations. Add comprehensive docstrings and comments that explain not just what the code does, but why certain design decisions were made. Include examples and explanations that 15-16 year old students can easily understand, focusing on making mathematical concepts clear and accessible.
   ```

   *This provides workshop context that influences the documentation style.*

3. Review and apply the enhanced documentation.

#### **Step 6: Error Handling Enhancement with Clear Intent**

**Technique Used: Clear Intent**

1. Review your calculator methods.
2. In Copilot Chat, state:

   ```
   I want to implement a robust error handling system that catches all possible mathematical errors, provides user-friendly error messages, and allows the program to continue running even after errors occur. Each error message should be educational and helpful.
   ```

   *This clearly states the intent for comprehensive error handling.*

3. Apply the suggested error handling improvements.

#### **Step 7: Final Integration with All Techniques**

**Technique Used: Role + Intent + Context (Combined)**

1. Select your entire `Calculator.py` file.
2. Use this comprehensive prompt:

   ```
   As a senior Python architect reviewing educational software, I want to refactor this calculator to follow Python best practices while ensuring it remains accessible to students. Given that this code will be demonstrated in a live workshop, optimize for readability, add type hints where appropriate, and ensure the code exemplifies clean coding principles that workshop participants should emulate.
   ```

   *This final prompt combines all techniques for a comprehensive review.*

3. Review all suggestions and create your final calculator implementation.

### Key Takeaways

By completing this module, you've learned to:

- **Use Role Prompting** to leverage specialized expertise (Python developer, UX designer, QA engineer, architect)
- **Provide Clear Intent** through specific, actionable requests
- **Give Context** that influences Copilot's design decisions (educational setting, workshop demonstration)
- **Combine techniques** for more sophisticated and targeted code generation

### Testing Your Calculator

Once complete, test your calculator by running:

```bash
python3 c101/Calculator.py
```

Your calculator should now demonstrate professional code quality while serving as an excellent example of strategic prompt engineering!

---

### Hands-On Demo: Building a CLI Text Editor

In this demonstration, we'll build a complete CLI text editor using different prompt engineering techniques, focusing on the EFC elements of the RIC-EFC framework. Each step will highlight which technique is being used.

#### Step 1: Scaffold the Project

In Copilot Chat, say:
```
Scaffold a CLI text editor project in a new folder '/text_editor' with only two empty files: 'main.py' for logic and 'ui.py' for the user interface, both in Python.
```
Follow Copilot's instructions to set up your project.

---

#### **Step 2: Core Class Structure with Format Specifications**

**Technique Used: Format (F)**

Open `c101/text_editor/main.py` and in Copilot Chat, say:
```
Create a TextEditor class using type hints, Google-style docstrings, and methods under 25 lines. Organize by: __init__, file ops, editing, display, utilities.
```
Review and implement the generated class structure.

---

#### **Step 3: Command System with Constraints**

**Technique Used: Constraints (C)**

Focus on the command parsing in `main.py` and in Copilot Chat, say:
```
Implement a command system using only the standard library. Commands: single chars, efficient for 10MB files, never crash, always validate input, backup before destructive ops, all commands (p, a, e <line>, d <line>, s, q, h) under 100ms for 1000 lines.
```
Implement the constrained command system.

#### **Step 4: User Interface with Examples and Format**

**Technique Used: Examples (E) + Format (F)**

Open `c101/text_editor/ui.py` and in Copilot Chat, say:
```
Design the UI like nano/vim: left line numbers, status line '[filename] [lines] [modified*] [position]', prompt 'Command (h for help):', errors as 'ERROR: ...', help as a table and so on.
```
Apply the interface improvements.

#### **Step 5: Error Handling with Constraints and Examples**

**Technique Used: Constraints (C) + Examples (E)**

Review both `main.py` and `ui.py` files and in Copilot Chat, add in #main.py and say:
```
Add error handling so the editor never crashes. Handle file permissions, disk space, invalid input. Use clear errors like: 'ERROR: Cannot open ...', 'ERROR: Line ... does not exist', 'ERROR: Cannot save ...'.
```
Enhance your error handling throughout the editor.

#### **Step 6: Testing Strategy with Format and Examples**

**Technique Used: Format (F) + Examples (E)**

Create a test section and in Copilot Chat, say:
```
create unit test for the #main.py and #ui.py files use #test_calculator.py as an example. Use unittest framework, mock file I/O, cover all commands, edge cases, error handling, and performance for large files.
```
Implement the comprehensive test suite.

#### **Step 7: Documentation with All EFC Elements**

**Technique Used: Examples (E) + Format (F) + Constraints (C)**

Select both `logic.py` and `ui.py` files and in Copilot Chat, say:
```
Document the CLI editor for beginners: add docstrings to both files, comments explain WHY, help text under 80 chars, all examples runnable. Create a simple README.md in the text_editor folder.
```
Apply the comprehensive documentation improvements.

### Testing Your CLI Text Editor

Once complete, test your editor by running:

```bash
cd c101
python3 -m text_editor.ui sample.txt
```

Your text editor should now demonstrate professional code quality while serving as an excellent example of strategic prompt engineering using the full RIC-EFC framework!

---

## Module 5 - Governance and Control

### Objective

Learn about governance and control for Copilot. By the end, you'll be able to:

1. Understand enterprise policies for Copilot access.
2. Configure security and privacy settings (like public code filtering).
3. Use the Copilot Trust Center for compliance info.

---

### Governance and Control

- **User Management:** Assign users and migrate easily.
- **Policy Management:** Set policies at enterprise/org level.
- **Code Filtering:** Filter or block public code matches.

**Tip:**  
Check out the [Copilot Trust Center](https://resources.github.com/copilot-trust-center/) for security, privacy, and compliance info.

---


