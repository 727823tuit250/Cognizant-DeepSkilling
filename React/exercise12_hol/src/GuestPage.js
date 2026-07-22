import React from 'react';

function GuestPage() {
    return (
        <div>
            <h2>Welcome Guest</h2>

            <h3>Flight Details</h3>

            <table border="1" cellPadding="10">
                <thead>
                    <tr>
                        <th>Flight Name</th>
                        <th>From</th>
                        <th>To</th>
                        <th>Price</th>
                    </tr>
                </thead>

                <tbody>
                    <tr>
                        <td>Air India</td>
                        <td>Chennai</td>
                        <td>Delhi</td>
                        <td>₹5000</td>
                    </tr>

                    <tr>
                        <td>IndiGo</td>
                        <td>Coimbatore</td>
                        <td>Bangalore</td>
                        <td>₹2500</td>
                    </tr>

                    <tr>
                        <td>SpiceJet</td>
                        <td>Madurai</td>
                        <td>Mumbai</td>
                        <td>₹6500</td>
                    </tr>
                </tbody>
            </table>

            <p>
                Login to book your ticket.
            </p>
        </div>
    );
}

export default GuestPage;