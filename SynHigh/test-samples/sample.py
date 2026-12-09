# Python Sample Code
# This demonstrates various Python syntax features

"""
Multi-line string / docstring
for testing comment highlighting
"""

# Variables and types
name = "Alice"
age = 30
height = 5.7
is_active = True
nothing = None

# String formatting
message = f"Hello, {name}! You are {age} years old."
old_format = "Name: %s, Age: %d" % (name, age)

# Lists, tuples, sets, and dictionaries
numbers = [1, 2, 3, 4, 5]
coordinates = (10, 20)
unique_items = {1, 2, 3, 3, 4}
person = {
    "name": "Bob",
    "age": 25,
    "active": True
}

# Function definition
def calculate_sum(a, b):
    """Calculate the sum of two numbers."""
    return a + b

# Lambda function
square = lambda x: x ** 2

# Class definition
class Animal:
    def __init__(self, name, species):
        self.name = name
        self.species = species
    
    def speak(self):
        print(f"{self.name} says hello!")
    
    @staticmethod
    def get_kingdom():
        return "Animalia"
    
    @classmethod
    def create_dog(cls, name):
        return cls(name, "Dog")

class Dog(Animal):
    def __init__(self, name, breed):
        super().__init__(name, "Dog")
        self.breed = breed
    
    def speak(self):
        print(f"{self.name} barks!")

# Control flow
if age >= 18:
    print("Adult")
elif age >= 13:
    print("Teenager")
else:
    print("Child")

# Loops
for i in range(5):
    print(i)

for num in numbers:
    if num == 3:
        continue
    print(num)

while age > 0:
    age -= 1
    if age == 10:
        break

# List comprehension
squares = [x**2 for x in range(10)]
evens = [x for x in numbers if x % 2 == 0]

# Dictionary comprehension
squared_dict = {x: x**2 for x in range(5)}

# Try-except-finally
try:
    result = 10 / 0
except ZeroDivisionError as e:
    print(f"Error: {e}")
except Exception as e:
    print(f"Unexpected error: {e}")
finally:
    print("Cleanup completed")

# With statement
with open("file.txt", "r") as file:
    content = file.read()

# Async/await
async def fetch_data():
    await some_async_function()
    return data

# Built-in functions
length = len(numbers)
maximum = max(numbers)
minimum = min(numbers)
total = sum(numbers)
sorted_list = sorted(numbers)
enumerated = list(enumerate(numbers))
zipped = list(zip([1, 2], ['a', 'b']))

# Type checking
type(name)  # str
isinstance(age, int)  # True
isinstance(numbers, list)  # True

# Boolean operators
result = True and False
result = True or False
result = not True

# Membership and identity
if 3 in numbers:
    print("Found")

if name is not None:
    print("Has value")

# Import statements
import os
from math import sqrt, pi
from datetime import datetime as dt

# Print and input
print("Hello, World!")
user_input = input("Enter your name: ")

# String methods
upper_name = name.upper()
lower_name = name.lower()
stripped = "  text  ".strip()
