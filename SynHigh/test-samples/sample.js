// JavaScript Sample Code
// This demonstrates various JavaScript syntax features

/* Multi-line comment
   for testing comment highlighting */

// Variables and constants
const API_KEY = "abc123";
let counter = 42;
var oldStyle = 3.14;

// Template literal
const message = `Hello, ${counter} items found`;

// Function declarations
function calculateTotal(items) {
    return items.reduce((sum, item) => sum + item.price, 0);
}

// Arrow function
const greet = (name) => {
    console.log("Hello, " + name);
};

// Class definition
class Person {
    constructor(name, age) {
        this.name = name;
        this.age = age;
    }
    
    static createDefault() {
        return new Person("Unknown", 0);
    }
    
    greet() {
        console.log(`Hi, I'm ${this.name}`);
    }
}

// Async/await
async function fetchData() {
    try {
        const response = await fetch("https://api.example.com/data");
        const data = await JSON.parse(response);
        return data;
    } catch (error) {
        console.error("Error:", error);
        throw error;
    } finally {
        console.log("Request completed");
    }
}

// Control flow
if (counter > 0) {
    console.log("Positive");
} else if (counter < 0) {
    console.log("Negative");
} else {
    console.log("Zero");
}

// Loops
for (let i = 0; i < 10; i++) {
    console.log(i);
}

while (counter > 0) {
    counter--;
}

// Arrays and objects
const numbers = [1, 2, 3, 4, 5];
const user = {
    name: "John",
    age: 30,
    active: true
};

// Destructuring
const { name, age } = user;
const [first, second, ...rest] = numbers;

// Built-in objects
const now = new Date();
const randomNum = Math.random();
const jsonString = JSON.stringify(user);

// Typeof and instanceof
typeof name; // "string"
user instanceof Object; // true

// Switch statement
switch (counter) {
    case 0:
        console.log("Zero");
        break;
    case 1:
        console.log("One");
        break;
    default:
        console.log("Other");
}

// Export/import (ES6 modules)
export default Person;
export { calculateTotal, greet };
