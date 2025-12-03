const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("PoC: unstake fails when vault has no allowance", function () {
  let DF, sDF, owner, alice, rewardVault;

  beforeEach(async () => {
    [owner, alice, rewardVault] = await ethers.getSigners();

    // Deploy ERC20
    const Token = await ethers.getContractFactory("MockERC20");
    DF = await Token.deploy("DF", "DF", ethers.utils.parseEther("1000000"));
    await DF.deployed();

    // Deploy contract with rewardVault
    const Staked = await ethers.getContractFactory("VulnerableStakedDF");
    sDF = await Staked.deploy(DF.address, rewardVault.address);
    await sDF.deployed();

    // Give Alice tokens
    await DF.transfer(alice.address, ethers.utils.parseEther("100"));

    // Alice approves staking
    await DF.connect(alice).approve(sDF.address, ethers.utils.parseEther("100"));

    // rewardVault DOES NOT approve the staking contract
    // await DF.connect(rewardVault).approve(sDF.address, ...);  <-- intentionally missing

    // Alice stakes 100 DF
    await sDF.connect(alice).stake(ethers.utils.parseEther("100"));
  });

  it("unstake reverts because rewardVault has no allowance", async () => {
    const aliceTokens = await sDF.balanceOf(alice.address);
    expect(aliceTokens).to.equal(ethers.utils.parseEther("100"));

    // Empty contract balance to force deficit
    await DF.connect(owner).transfer(owner.address, await DF.balanceOf(sDF.address));

    // Now unstake MUST try to pull from rewardVault, but allowance = 0 → revert
    await expect(
      sDF.connect(alice).unstake(aliceTokens)
    ).to.be.reverted;

    // Optional: prove her tokens were burned → PERMANENT LOSS
    const remaining = await sDF.balanceOf(alice.address);
    console.log("Remaining sDF after failed unstake:", remaining.toString());
  });
});
