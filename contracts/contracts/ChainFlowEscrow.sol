// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/token/ERC20/utils/SafeERC20Upgradeable.sol";
import "@openzeppelin/contracts-upgradeable/token/ERC20/IERC20Upgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/ReentrancyGuardUpgradeable.sol";

contract ChainFlowEscrow is Initializable, AccessControlUpgradeable, UUPSUpgradeable, ReentrancyGuardUpgradeable {
    using SafeERC20Upgradeable for IERC20Upgradeable;

    bytes32 public constant UPGRADER_ROLE = keccak256("UPGRADER_ROLE");

    enum EscrowStatus { AWAITING_PAYMENT, AWAITING_DELIVERY, COMPLETE, REFUNDED }

    struct Escrow {
        address buyer;
        address seller;
        address arbiter;
        IERC20Upgradeable token;
        uint256 amount;
        EscrowStatus status;
    }

    mapping(uint256 => Escrow) public escrows;
    uint256 public nextEscrowId;

    event EscrowCreated(uint256 indexed escrowId, address indexed buyer, address indexed seller, uint256 amount);
    event EscrowFunded(uint256 indexed escrowId);
    event EscrowPaid(uint256 indexed escrowId);
    event EscrowRefunded(uint256 indexed escrowId);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(address defaultAdmin, address upgrader)
        initializer public
    {
        __AccessControl_init();
        __UUPSUpgradeable_init();
        __ReentrancyGuard_init();

        _grantRole(DEFAULT_ADMIN_ROLE, defaultAdmin);
        _grantRole(UPGRADER_ROLE, upgrader);
    }

    function createEscrow(address seller, address arbiter, address token, uint256 amount) external returns (uint256) {
        uint256 escrowId = nextEscrowId++;
        escrows[escrowId] = Escrow({
            buyer: msg.sender,
            seller: seller,
            arbiter: arbiter,
            token: IERC20Upgradeable(token),
            amount: amount,
            status: EscrowStatus.AWAITING_PAYMENT
        });

        emit EscrowCreated(escrowId, msg.sender, seller, amount);
        return escrowId;
    }

    function fundEscrow(uint256 escrowId) external nonReentrant {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.status == EscrowStatus.AWAITING_PAYMENT, "Invalid status");
        require(msg.sender == escrow.buyer, "Only buyer can fund");

        escrow.status = EscrowStatus.AWAITING_DELIVERY;
        escrow.token.safeTransferFrom(msg.sender, address(this), escrow.amount);

        emit EscrowFunded(escrowId);
    }

    function releaseFunds(uint256 escrowId) external nonReentrant {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.status == EscrowStatus.AWAITING_DELIVERY, "Invalid status");
        require(msg.sender == escrow.buyer || msg.sender == escrow.arbiter, "Only buyer or arbiter can release");

        escrow.status = EscrowStatus.COMPLETE;
        escrow.token.safeTransfer(escrow.seller, escrow.amount);

        emit EscrowPaid(escrowId);
    }

    function refundBuyer(uint256 escrowId) external nonReentrant {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.status == EscrowStatus.AWAITING_DELIVERY, "Invalid status");
        require(msg.sender == escrow.seller || msg.sender == escrow.arbiter, "Only seller or arbiter can refund");

        escrow.status = EscrowStatus.REFUNDED;
        escrow.token.safeTransfer(escrow.buyer, escrow.amount);

        emit EscrowRefunded(escrowId);
    }

    function _authorizeUpgrade(address newImplementation)
        internal
        onlyRole(UPGRADER_ROLE)
        override
    {}
}
