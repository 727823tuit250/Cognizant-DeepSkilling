import React from 'react';
import './App.css';
import officeImage from './images/office.jpg';

function App() {

    const officeList = [
        {
            name: "Tech Park Office",
            rent: 55000,
            address: "Tidel Park, Chennai"
        },
        {
            name: "Business Tower",
            rent: 75000,
            address: "MG Road, Bengaluru"
        },
        {
            name: "Corporate Hub",
            rent: 62000,
            address: "Hitech City, Hyderabad"
        }
    ];

    return (
        <div className="container">

            <h1>Office Space Rental App</h1>

            {officeList.map((office, index) => (

                <div className="office-card" key={index}>

                    <img
                        src={officeImage}
                        alt="Office Space"
                        className="office-image"
                    />

                    <h2>{office.name}</h2>

                    <p>
                        <strong>Rent:</strong>

                        <span
                            style={{
                                color: office.rent < 60000 ? "red" : "green",
                                fontWeight: "bold"
                            }}
                        >
                            {" "}₹{office.rent}
                        </span>

                    </p>

                    <p>
                        <strong>Address:</strong> {office.address}
                    </p>

                </div>

            ))}

        </div>
    );
}

export default App;