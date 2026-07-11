// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract MedicalRecords {
    struct Record {
        string ipfsCid;
        string sha256Hash;
        string fileName;
        string fileType;
        uint256 timestamp;
        address uploadedBy;
    }

    // Mapping from patient address to their list of medical records
    mapping(address => Record[]) private patientRecords;

    // Mapping from patient address to doctor address to check if access is granted
    // accessAllowed[patient][doctor] = true/false
    mapping(address => mapping(address => bool)) private accessAllowed;

    // Events for blockchain transaction logs
    event RecordUploaded(
        address indexed patient,
        string ipfsCid,
        string sha256Hash,
        string fileName,
        string fileType,
        uint256 timestamp,
        address indexed uploadedBy
    );

    event AccessGranted(
        address indexed patient,
        address indexed doctor,
        uint256 timestamp
    );

    event AccessRevoked(
        address indexed patient,
        address indexed doctor,
        uint256 timestamp
    );

    // Modifier to check if caller is authorized to access patient records
    modifier onlyAuthorized(address _patient) {
        require(
            msg.sender == _patient || accessAllowed[_patient][msg.sender],
            "MedicalRecords: Access denied. Not authorized."
        );
        _;
    }

    /**
     * @dev Add a medical record for a patient.
     * Accessible by the patient themselves or an authorized doctor.
     */
    function addRecord(
        address _patient,
        string memory _ipfsCid,
        string memory _sha256Hash,
        string memory _fileName,
        string memory _fileType
    ) public onlyAuthorized(_patient) {
        Record memory newRecord = Record({
            ipfsCid: _ipfsCid,
            sha256Hash: _sha256Hash,
            fileName: _fileName,
            fileType: _fileType,
            timestamp: block.timestamp,
            uploadedBy: msg.sender
        });

        patientRecords[_patient].push(newRecord);

        emit RecordUploaded(
            _patient,
            _ipfsCid,
            _sha256Hash,
            _fileName,
            _fileType,
            block.timestamp,
            msg.sender
        );
    }

    /**
     * @dev Grant record access to a doctor.
     */
    function grantAccess(address _doctor) public {
        require(_doctor != address(0), "MedicalRecords: Invalid doctor address");
        require(_doctor != msg.sender, "MedicalRecords: Cannot grant access to yourself");
        accessAllowed[msg.sender][_doctor] = true;
        emit AccessGranted(msg.sender, _doctor, block.timestamp);
    }

    /**
     * @dev Revoke record access from a doctor.
     */
    function revokeAccess(address _doctor) public {
        require(_doctor != address(0), "MedicalRecords: Invalid doctor address");
        accessAllowed[msg.sender][_doctor] = false;
        emit AccessRevoked(msg.sender, _doctor, block.timestamp);
    }

    /**
     * @dev Fetch all records of a patient.
     * Restricted to the patient or authorized doctor.
     */
    function getRecords(address _patient)
        public
        view
        onlyAuthorized(_patient)
        returns (Record[] memory)
    {
        return patientRecords[_patient];
    }

    /**
     * @dev Check if a doctor has access to a patient's records.
     */
    function hasAccess(address _patient, address _doctor)
        public
        view
        returns (bool)
    {
        if (_patient == _doctor) {
            return true;
        }
        return accessAllowed[_patient][_doctor];
    }
}
