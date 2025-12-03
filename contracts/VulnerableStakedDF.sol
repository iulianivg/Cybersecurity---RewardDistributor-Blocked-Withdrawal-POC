// SPDX-License-Identifier: MIT
pragma solidity ^0.6.12;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/SafeERC20.sol";
import "@openzeppelin/contracts/math/SafeMath.sol";

contract VulnerableStakedDF {
    using SafeMath for uint256;
    using SafeERC20 for IERC20;

    IERC20 public DF;
    address public rewardDistributor;

    mapping(address => uint256) public balanceOf;
    uint256 public totalSupply;

    constructor(IERC20 _df, address _vault) public {
        DF = _df;
        rewardDistributor = _vault;
    }

    function stake(uint256 amount) external {
        balanceOf[msg.sender] = balanceOf[msg.sender].add(amount);
        totalSupply = totalSupply.add(amount);
        DF.safeTransferFrom(msg.sender, address(this), amount);
    }

    function unstake(uint256 tokenAmount) external {
        require(tokenAmount > 0);

        // burn BEFORE vault transfer
        balanceOf[msg.sender] = balanceOf[msg.sender].sub(tokenAmount);
        totalSupply = totalSupply.sub(tokenAmount);

        uint256 underlying = tokenAmount;

        // vulnerable pull + allowance-dependent
        // if rewardDistributor has NOT approved → revert
        uint256 deficit = underlying.sub(DF.balanceOf(address(this)));
        if (deficit > 0) {
            DF.safeTransferFrom(rewardDistributor, address(this), deficit); 
        }

        DF.safeTransfer(msg.sender, underlying);
    }
}
