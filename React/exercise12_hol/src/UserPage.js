import React from 'react';

function UserPage() {
    return (
        <div>
            <h2>Welcome User</h2>

            <h3>Book Your Ticket</h3>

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

            <br />

            <button>
                Book Ticket
            </button>
        </div>
    );
}

export default UserPage;