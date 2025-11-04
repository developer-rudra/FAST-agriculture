document.getElementById("showResultsBtn").addEventListener("click", loadData);

// Convert availability text to star rating
function getAvailabilityStars(level) {
  let stars = "";
  let value = 0;
  if(level.toLowerCase() === "high") value = 5;
  else if(level.toLowerCase() === "medium") value = 3;
  else if(level.toLowerCase() === "low") value = 1;

  for(let i = 1; i <= 5; i++) {
    if(i <= value) stars += '<i class="fa-solid fa-star"></i>';
    else stars += '<i class="fa-regular fa-star"></i>';
  }
  return stars;
}

// Assign days to locations
const weekDays = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const locationDays = {}; 
let dayIndex = 0;
const locations = ["akurdi","punawale","chinchwad","kalewadi","thergaon","ravet","nigdi","pimpri","tathawade","wakad"];
locations.forEach(loc => {
  locationDays[loc] = weekDays[dayIndex % 7]; // cycle if more locations than 7
  dayIndex++;
});

async function loadData() {
  const location = document.getElementById("locationSelect").value;
  const category = document.getElementById("categorySelect").value;
  const sortOption = document.getElementById("sortSelect").value;

  const response = await fetch("market-data.json");
  const data = await response.json();

  let filtered = data;

  if (category !== "all") filtered = filtered.filter(item => item.category === category);

  let finalList = [];
  filtered.forEach(item => {
    if (location === "all") {
      for (const loc in item.prices) {
        finalList.push({
          name: item.name,
          category: item.category,
          location: loc,
          price: item.prices[loc],
          availability: item.availability
        });
      }
    } else if (item.prices[location]) {
      finalList.push({
        name: item.name,
        category: item.category,
        location,
        price: item.prices[location],
        availability: item.availability
      });
    }
  });

if (sortOption === "lowToHigh") {
    finalList.sort((a, b) => parseInt(a.price.split("-")[0]) - parseInt(b.price.split("-")[0]));
} else if (sortOption === "highToLow") {
    finalList.sort((a, b) => parseInt(b.price.split("-")[1]) - parseInt(a.price.split("-")[1]));
} else if (sortOption === "availability") {
    // Convert availability to numeric value
    const getAvailabilityValue = (level) => {
        if(level.toLowerCase() === "high") return 5;
        if(level.toLowerCase() === "medium") return 3;
        if(level.toLowerCase() === "low") return 1;
        return 0;
    };
    finalList.sort((a, b) => getAvailabilityValue(b.availability) - getAvailabilityValue(a.availability));
}


const tbody = document.getElementById("tableBody");
tbody.innerHTML = "";

// Fill the table rows
finalList.forEach(item => {
  const row = document.createElement("tr");
  row.innerHTML = `
    <td>${item.name}</td>
    <td>${item.category}</td>
    <td>${item.location.charAt(0).toUpperCase() + item.location.slice(1)}</td>
    <td>₹${item.price}</td>
    <td class="availability">${getAvailabilityStars(item.availability)}</td>
    <td>${locationDays[item.location]}</td>
  `;
  tbody.appendChild(row);
});

// Show the table after populating
document.querySelector(".market-table-container").style.display = "block";

}
